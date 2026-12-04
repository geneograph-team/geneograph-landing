import { languages, defaultLanguage } from './languages.js';
import Eleventy from '@11ty/eleventy';
import { createTranslators } from './localization.js';
import { selectEdition } from './site-edition.js';
import { navigation } from './navigation.js';
import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const mode = process.argv[2];

async function sourceFiles(directory, prefix = '')
{
    const result = [];
    for (const entry of await readdir(path.join(directory, prefix), { withFileTypes: true }))
    {
        const name = path.posix.join(prefix, entry.name);
        if (entry.isDirectory()) result.push(...await sourceFiles(directory, name));
        else if (entry.isFile()) result.push(name);
        else throw new Error(`Unsupported source entry: ${name}`);
    }
    return result.sort();
}

try
{
    await rm('bin', { recursive: true, force: true });
    if (process.argv.length > 4) throw new Error('Unexpected build arguments');
    const siteEdition = selectEdition(mode, process.argv[3]);
    const allowed = JSON.parse(await readFile('build/assets-manifest.json', 'utf8'));
    if (JSON.stringify(await sourceFiles('src')) !== JSON.stringify(allowed))
    {
        throw new Error('Source files differ from the build allowlist');
    }
    if (allowed.some(name => name === 'redesign' || name.startsWith('redesign/')))
        throw new Error('The redesign output namespace is reserved');
    await cp('src', 'bin', { recursive: true });

    if (siteEdition === 'redesign')
    {
        const redesignAssets = JSON.parse(await readFile('build/redesign/assets-manifest.json', 'utf8'));
        const localAssets = JSON.parse(await readFile('build/redesign/local-assets-manifest.json', 'utf8'));
        let actual;
        try { actual = await sourceFiles('build/redesign/assets'); }
        catch (error)
        {
            if (error.code !== 'ENOENT') throw error;
            actual = [];
        }
        const allAssets = [...redesignAssets, ...localAssets].sort();
        if (JSON.stringify(actual) !== JSON.stringify(allAssets))
            throw new Error('Redesign assets differ from the build allowlist');
        const includedAssets = mode === 'local-test' ? allAssets : redesignAssets;
        for (const name of includedAssets)
            await cp(path.join('build/redesign/assets', name), path.join('bin/redesign', name));
        if (mode === 'local-test')
            await cp('build/redesign/showcase.css', 'bin/redesign/showcase.css');
    }

    // Runtime form text is generated from the same locale catalogs as page content.
    const catalogs = Object.fromEntries(await Promise.all(languages.map(async ({ id: locale }) =>
        [locale, JSON.parse(await readFile(`build/locales/${locale}.json`, 'utf8'))])));
    const pseudo = process.env.GENEOGRAPH_PSEUDO_LOCALE === '1';
    if (pseudo && (mode !== 'local-test' || !path.resolve(process.cwd()).includes(path.join('tests', 'temp') + path.sep)))
        throw new Error('Pseudo builds are restricted to disposable test fixtures');
    const expand = (value) => typeof value === 'string'
        ? value + ' [expanded]'
        : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expand(item)]));
    if (pseudo) catalogs.ar = expand(catalogs.en);
    const translators = await createTranslators(catalogs);
    let designTranslators = {};
    if (siteEdition === 'redesign')
    {
        const designCatalogs = Object.fromEntries(await Promise.all(languages.map(async ({ id }) =>
            [id, JSON.parse(await readFile(`build/redesign/locales/${id}.json`, 'utf8'))])));
        if (pseudo) designCatalogs.ar = expand(designCatalogs.en);
        designTranslators = await createTranslators(designCatalogs);
    }
    const links = JSON.parse(await readFile('build/links.json', 'utf8'));

    const locales = pseudo ? [...languages, { id: 'ar', name: 'Pseudo', prefix: 'qa/', sourcePrefix: '', dir: 'rtl' }] : languages;
    const generator = new Eleventy('build/pages', 'bin', {
        quietMode: true,
        config(config)
        {
            config.setTemplateFormats(['njk']);
            config.setNunjucksEnvironmentOptions({ autoescape: true });
            config.addGlobalData('locales', locales);
            config.addGlobalData('navigation', navigation);
            config.addGlobalData('siteEdition', siteEdition);
            config.addGlobalData('buildMode', mode);
            config.addFilter('design', (key, locale) => { if (!designTranslators[locale]) throw new Error('Unsupported design locale'); return designTranslators[locale](key); });
            config.addFilter('link', (key, locale) =>
            {
                const parts = key.split('.');
                if (parts.length !== 3 || parts[0] !== 'links' || typeof links[parts[1]]?.[parts[2]] !== 'string')
                    throw new Error(`Missing link configuration: ${key}`);
                return links[parts[1]][parts[2]].replaceAll('{locale}', encodeURIComponent(locale));
            });
            config.addFilter('tr', (key, locale) => {
                if (!Object.hasOwn(translators, locale)) throw new Error('Unsupported locale');
                try { return translators[locale](key); }
                catch (error) { console.error(error.message); throw error; }
            });
        }
    });
    await generator.write();

    const publicOrigin = 'https://geneograph.com';
    const publicPages = ['index', 'contact', 'legal', ...(siteEdition === 'redesign' && navigation.about ? [navigation.about] : [])];
    const renderedPages = mode === 'local-test' && siteEdition === 'redesign'
        ? [...publicPages, 'getting-started'] : publicPages;
    for (const locale of locales)
    {
        for (const page of renderedPages)
        {
            const outputDirectory = locale.prefix + (page === 'index' ? '' : page + '/');
            const outputFile = path.join('bin', outputDirectory, 'index.html');
            let html = await readFile(outputFile, 'utf8');
            const oldBase = publicOrigin + '/' + (locale.sourcePrefix ?? locale.prefix);
            html = html.replace(/\b(href|src)="([^"]*)"/g, (original, attribute, value) =>
            {
                if (!value || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return original;
                const parsed = new URL(value.replaceAll('&amp;', '&'), oldBase);
                let target = parsed.pathname;
                const targetLocale = locales.filter(item => item.prefix && target.startsWith('/' + item.prefix)).sort((a, b) => b.prefix.length - a.prefix.length)[0];
                const prefix = '/' + (targetLocale?.prefix ?? '');
                const name = target.slice(prefix.length);
                if (name === '' || name === 'index.html') target = prefix + 'index.html';
                else if (name === 'contact.html' || name === 'legal.html') target = prefix + name.slice(0, -5) + '/index.html';
                else if (name === 'privacy.html' || name === 'licenses.html')
                {
                    target = prefix + 'legal/index.html';
                    if (!parsed.hash) parsed.hash = name === 'privacy.html' ? '#privacy' : '#licenses';
                }
                const relative = path.posix.relative('/' + outputDirectory, target) || 'index.html';
                const resolved = relative + parsed.search + parsed.hash;
                return attribute + '="' + resolved.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"';
            });
            // Local-only drafts get relative links, but no public SEO metadata.
            if (!publicPages.includes(page))
            {
                await writeFile(outputFile, html);
                continue;
            }
            const canonicalPath = '/' + outputDirectory;
            const alternates = locales.map(({ id: lang, prefix: localePrefix }) => {
                const prefix = '/' + localePrefix;
                const route = prefix + (page === 'index' ? '' : page + '/');
                return '<link rel="alternate" hreflang="' + lang + '" href="' + publicOrigin + route + '">';
            }).join('\n        ');
            const defaultRoute = '/' + locales.find(item => item.id === defaultLanguage).prefix + (page === 'index' ? '' : page + '/');
            html = html.replace('</head>', '<link rel="canonical" href="' + publicOrigin + canonicalPath + '">\n        ' + alternates + '\n        <link rel="alternate" hreflang="x-default" href="' + publicOrigin + defaultRoute + '">\n    </head>');
            await writeFile(outputFile, html);
        }
    }
    for (const locale of locales)
    {
        for (const name of ['contact.html', 'legal.html', 'privacy.html', 'licenses.html'])
            await rm(path.join('bin', locale.prefix, name), { force: true });
    }
    await writeFile('bin/_redirects', '/legal.html /legal/ 301\n/ru/legal.html /ru/legal/ 301\n/contact.html /contact/ 301\n/ru/contact.html /ru/contact/ 301\n');
    const urls = locales.flatMap(locale => publicPages.map(page => publicOrigin + '/' + locale.prefix + (page === 'index' ? '' : page + '/')));
    await writeFile('bin/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>\n');

    const fields = ['sending', 'researchPending', 'researchSuccess', 'contactPending', 'contactSuccess'];
    const messages = Object.fromEntries(Object.keys(translators).map((locale) =>
        [locale, Object.fromEntries(fields.map((field) => [field, translators[locale](`form.${field}`)]))]));
    const handlerFile = 'bin/ResearchGroup.js';
    let handler = await readFile(handlerFile, 'utf8');
    const marker = '__GENEO_FORM_MESSAGES__';
    if (!handler.includes(marker)) throw new Error('Form translation marker missing');
    handler = handler.replace(marker, JSON.stringify(messages) + "[document.documentElement.lang]");
    await writeFile(handlerFile, handler);

    const languageMessages = Object.fromEntries(Object.keys(translators).map((locale) =>
        [locale, Object.fromEntries(['label', 'suggestion', 'action', 'dismiss'].map((field) => [field, translators[locale](`language.${field}`)]))]));
    const languageFile = 'bin/Language.js';
    let languageScript = await readFile(languageFile, 'utf8');
    if (!languageScript.includes('__GENEO_LANGUAGE_MESSAGES__')) throw new Error('Language translation marker missing');
    languageScript = languageScript.replace('__GENEO_LANGUAGE_MESSAGES__', JSON.stringify(languageMessages));
    languageScript = languageScript.replace('__GENEO_LANGUAGES__', JSON.stringify(locales.map(locale => locale.id)));
    await writeFile(languageFile, languageScript);



    if (mode === 'local-test')
    {
        const pages = locales.flatMap(locale => ['index.html', 'contact/index.html'].map(name => ({ locale, page: locale.prefix + name })));
        for (const { locale, page } of pages)
        {
            const filename = path.join('bin', page);
            let html = await readFile(filename, 'utf8');
            const endpoint = 'action="https://api.web3forms.com/submit" method="POST"';
            const key = /\s*<input type="hidden" name="access_key" value="[^"]+">/;
            if (!html.includes(endpoint) || !key.test(html))
            {
                throw new Error(`Unexpected form structure: ${page}`);
            }
            html = html.replace(endpoint, 'action="#" method="GET"');
            html = html.replace(key, '');
            const notice = translators[locale.id]('form.localTestNotice')
                .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
            html = html.replace('type="submit"', 'type="submit" disabled');
            // The redesigned homepage omits the visual testing notice; isolation is unchanged.
            if (siteEdition !== 'redesign' || page !== locale.prefix + 'index.html')
                html = html.replace('</form>', `<p role="status">${notice}</p></form>`);
            await writeFile(filename, html);
        }

        const filename = 'bin/ResearchGroup.js';
        let js = await readFile(filename, 'utf8');
        const start = js.indexOf('            const response = await fetch(form.action,');
        const end = js.indexOf('            if (!response.ok || result.success !== true)', start);
        if (start < 0 || end < 0)
        {
            throw new Error('Unexpected form handler structure');
        }
        js = js.slice(0, start) + "            const response = { ok: !form.elements.email.value.endsWith('@example.invalid') };\n            const result = { success: response.ok };\n" + js.slice(end);
        const anchor = "    form.addEventListener('submit', async (event) =>";
        if (!js.includes(anchor))
        {
            throw new Error('Form initialization anchor missing');
        }
        js = js.replace(anchor, "    submitButton.disabled = false;\n\n" + anchor);
        await writeFile(filename, js);
        await writeFile('bin/_headers', '/*\n  X-Robots-Tag: noindex, nofollow\n');
    }

    const license = await readFile('LICENSE.txt');
    if (!license.equals(await readFile('bin/LICENSE.txt')))
    {
        throw new Error('Distributed license differs from the root license');
    }

    async function validate(directory)
    {
        for (const entry of await readdir(directory, { withFileTypes: true }))
        {
            const filename = path.join(directory, entry.name);
            if (entry.isDirectory())
            {
                await validate(filename);
            }
            else if (/\.(html|css|js)$/.test(entry.name))
            {
                const content = await readFile(filename, 'utf8');

                if (entry.name.endsWith('.html'))
                {
                    for (const match of content.matchAll(/\b(?:href|src)="([^"]*)"/gi))
                    {
                        const value = match[1].trim();
                        const scheme = value.match(/^([a-z][a-z0-9+.-]*):/i);
                        if (value.startsWith('//') || /[\u0000-\u001f\u007f\\]/.test(value) || (scheme && !['https', 'mailto'].includes(scheme[1].toLowerCase())))
                            throw new Error(`Unsafe link in ${filename}`);
                    }
                }

                if (content.includes('node_modules/') || (mode === 'local-test' && /api\.web3forms\.com\/submit|name="access_key"/.test(content)))
                {
                    throw new Error(`Unsafe output: ${filename}`);
                }
            }
        }
    }
    await validate('bin');
    console.log(`Built ${mode} / ${siteEdition} artifact`);

}
catch (error)
{
    await rm('bin', { recursive: true, force: true });
    throw error;
}
