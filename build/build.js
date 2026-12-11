import { languages, defaultLanguage, validateLanguages } from './languages.js';
import Eleventy from '@11ty/eleventy';
import { createTranslators, renderLinks } from './localization.js';
import { navigation } from './navigation.js';
import { isTemplate, localTestOnly, publishedPath } from './assets.js';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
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
    if (!['production', 'local-test'].includes(mode)) throw new Error('Choose production or local-test');
    if (process.argv.length > 3) throw new Error('Unexpected build arguments');
    validateLanguages(languages);
    const allowed = JSON.parse(await readFile('build/assets-manifest.json', 'utf8'));
    const published = (await sourceFiles('src')).filter(source => !isTemplate(source));
    if (JSON.stringify(published) !== JSON.stringify(allowed))
    {
        throw new Error('Source files differ from the build allowlist');
    }
    for (const source of published)
    {
        if (mode !== 'local-test' && localTestOnly.includes(source)) continue;
        const target = path.join('bin', publishedPath(source));
        await mkdir(path.dirname(target), { recursive: true });
        await cp(path.join('src', source), target);
    }

    // Runtime form text is generated from the same locale catalogs as page content.
    const catalogs = Object.fromEntries(await Promise.all(languages.map(async ({ id: locale }) =>
        [locale, JSON.parse(await readFile(`locales/${locale}.json`, 'utf8'))])));
    const pseudo = process.env.GENEOGRAPH_PSEUDO_LOCALE === '1';
    if (pseudo && (mode !== 'local-test' || !path.resolve(process.cwd()).includes(path.join('tests', 'temp') + path.sep)))
        throw new Error('Pseudo builds are restricted to disposable test fixtures');
    const expand = (value) => typeof value === 'string'
        ? value + ' [expanded]'
        : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expand(item)]));
    if (pseudo) catalogs.ar = expand(catalogs.en);
    const translators = await createTranslators(catalogs);
    const links = JSON.parse(await readFile('build/links.json', 'utf8'));

    const locales = pseudo ? [...languages, { id: 'ar', name: 'Pseudo', prefix: 'qa/', sourcePrefix: '', dir: 'rtl', demoLanguage: null, longHeadlines: true }] : languages;
    const generator = new Eleventy('src/pages', 'bin', {
        quietMode: true,
        config(config)
        {
            config.setTemplateFormats(['njk']);
            config.setIncludesDirectory('../templates');
            config.setNunjucksEnvironmentOptions({ autoescape: true });
            config.addGlobalData('locales', locales);
            config.addGlobalData('navigation', navigation);
            config.addGlobalData('buildMode', mode);
            config.addFilter('link', (key, locale) =>
            {
                if (!Object.hasOwn(links, key) || typeof links[key] !== 'string')
                    throw new Error(`Missing link configuration: ${key}`);
                const target = locales.find(language => language.id === locale);
                const demoLanguage = target?.demoLanguage ?? languages.find(language => language.id === defaultLanguage).demoLanguage;
                return links[key].replaceAll('{locale}', encodeURIComponent(demoLanguage));
            });
            config.addFilter('tr', (key, locale) => {
                if (!Object.hasOwn(translators, locale)) throw new Error('Unsupported locale');
                try { return translators[locale](key); }
                catch (error) { console.error(error.message); throw error; }
            });
            // Sentences with named link markers; the result is escaped HTML for `| safe`.
            config.addFilter('trLinks', (key, locale, hrefs) =>
            {
                if (!Object.hasOwn(translators, locale)) throw new Error('Unsupported locale');
                try { return renderLinks(translators[locale](key), hrefs, key); }
                catch (error) { console.error(error.message); throw error; }
            });
        }
    });
    await generator.write();

    const publicOrigin = 'https://geneograph.com';
    const publicPages = ['index', 'contact', 'legal', ...[navigation.about, ...navigation.resources.map(item => item.route)].filter(Boolean)];
    for (const locale of locales)
    {
        for (const page of publicPages)
        {
            const outputDirectory = locale.prefix + (page === 'index' ? '' : page + '/');
            const outputFile = path.join('bin', outputDirectory, 'index.html');
            let html = await readFile(outputFile, 'utf8');
            const oldBase = publicOrigin + '/' + (locale.sourcePrefix ?? locale.prefix);
            // Root-relative links become relative to the page, with directory links
            // pointing at their index.html.
            const relativeUrl = value =>
            {
                if (!value || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return value;
                const parsed = new URL(value.replaceAll('&amp;', '&'), oldBase);
                let target = parsed.pathname;
                if (target.endsWith('/')) target += 'index.html';
                const relative = path.posix.relative('/' + outputDirectory, target) || 'index.html';
                return (relative + parsed.search + parsed.hash).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
            };
            html = html.replace(/\b(href|src)="([^"]*)"/g, (original, attribute, value) => attribute + '="' + relativeUrl(value) + '"');
            html = html.replace(/\bsrcset="([^"]*)"/g, (original, value) =>
                'srcset="' + value.split(',').map(candidate => candidate.trim().replace(/^\S+/, url => relativeUrl(url))).join(', ') + '"');
            const canonicalPath = '/' + outputDirectory;
            const alternates = locales.map(({ id: lang, prefix: localePrefix }) => {
                const prefix = '/' + localePrefix;
                const route = prefix + (page === 'index' ? '' : page + '/');
                return '<link rel="alternate" hreflang="' + lang + '" href="' + publicOrigin + route + '">';
            }).join('\n        ');
            const defaultRoute = '/' + locales.find(item => item.id === defaultLanguage).prefix + (page === 'index' ? '' : page + '/');
            const headLinks = '<link rel="canonical" href="' + publicOrigin + canonicalPath + '">\n        ' + alternates + '\n        <link rel="alternate" hreflang="x-default" href="' + publicOrigin + defaultRoute + '">\n    </head>';
            html = html.replace('</head>', () => headLinks);
            await writeFile(outputFile, html);
        }
    }
    const urls = locales.flatMap(locale => publicPages.map(page => publicOrigin + '/' + locale.prefix + (page === 'index' ? '' : page + '/')));
    await writeFile('bin/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>\n');

    // Generated payloads are inserted with callbacks so `$&` and similar
    // sequences in translations stay literal.
    const fields = ['sending', 'researchPending', 'researchSuccess', 'contactPending', 'contactSuccess'];
    const messages = Object.fromEntries(Object.keys(translators).map((locale) =>
        [locale, Object.fromEntries(fields.map((field) => [field, translators[locale](`form.${field}`)]))]));
    const handlerFile = 'bin/assets/shared/forms.js';
    let handler = await readFile(handlerFile, 'utf8');
    const marker = '__GENEO_FORM_MESSAGES__';
    if (!handler.includes(marker)) throw new Error('Form translation marker missing');
    handler = handler.replace(marker, () => JSON.stringify(messages) + '[document.documentElement.lang]');
    await writeFile(handlerFile, handler);

    const languageMessages = Object.fromEntries(Object.keys(translators).map((locale) =>
        [locale, Object.fromEntries(['label', 'suggestion', 'action', 'dismiss'].map((field) => [field, translators[locale](`language.${field}`)]))]));
    const languageFile = 'bin/assets/core/language.js';
    let languageScript = await readFile(languageFile, 'utf8');
    if (!languageScript.includes('__GENEO_LANGUAGE_MESSAGES__')) throw new Error('Language translation marker missing');
    languageScript = languageScript.replace('__GENEO_LANGUAGE_MESSAGES__', () => JSON.stringify(languageMessages));
    languageScript = languageScript.replace('__GENEO_LANGUAGES__', () => JSON.stringify(Object.fromEntries(locales.map(({ id, dir }) => [id, dir]))));
    await writeFile(languageFile, languageScript);



    // Templates render the live form service only in production. Fail closed if
    // either mode's form pages come out differently.
    const endpoint = 'action="https://api.web3forms.com/submit" method="POST"';
    for (const locale of locales)
    {
        for (const page of ['index.html', 'contact/index.html'])
        {
            const html = await readFile(path.join('bin', locale.prefix, page), 'utf8');
            const forms = html.match(/<form\b[^>]*>/g) || [];
            const live = forms.length > 0 && forms.every(form => form.includes(endpoint)) && /name="access_key" value="[^"]+"/.test(html);
            const simulated = forms.length > 0 && forms.every(form => /\saction="#" method="GET" data-simulated\b/.test(form))
                && (html.match(/type="submit" disabled/g) || []).length === forms.length;
            if (mode === 'production' ? !live || html.includes('data-simulated') : !simulated)
                throw new Error(`Unexpected ${mode} form configuration: ${locale.prefix}${page}`);
        }
    }
    if (mode === 'local-test')
        await writeFile('bin/_headers', '/*\n  X-Robots-Tag: noindex, nofollow\n');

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
    console.log(`Built ${mode} artifact`);

}
catch (error)
{
    await rm('bin', { recursive: true, force: true });
    throw error;
}
