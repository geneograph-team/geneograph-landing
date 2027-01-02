import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, rm, mkdir, mkdtemp, cp, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { languages } from '../../build/languages.js';
import { createTranslators } from '../../build/localization.js';
import { localTestOnly, publishedPath } from '../../build/assets.js';
import { navigation } from '../../build/navigation.js';

async function files(dir, prefix = '')
{
    const found = [];
    for (const entry of await readdir(path.join(dir, prefix), { withFileTypes: true }))
    {
        const name = path.posix.join(prefix, entry.name);
        if (entry.isDirectory()) found.push(...await files(dir, name));
        else if (entry.isFile()) found.push(name);
        else throw new Error('Unsupported output entry');
    }
    return found.sort();
}

const temporaryRoot = path.resolve('tests/temp');
await mkdir(temporaryRoot, { recursive: true });
const fixture = await mkdtemp(path.join(temporaryRoot, 'landing-failure-'));
try
{
    await cp('build', path.join(fixture, 'build'), { recursive: true });
    await mkdir(path.join(fixture, 'src'));
    await mkdir(path.join(fixture, 'bin'));
    await writeFile(path.join(fixture, 'bin', 'stale.txt'), 'stale');
    assert.throws(() => execFileSync(process.execPath, ['build/build.js', 'production'], { cwd: fixture, stdio: 'pipe' }));
    await assert.rejects(access(path.join(fixture, 'bin', 'stale.txt')));
}
finally
{
    await rm(fixture, { recursive: true, force: true });
}

// A disposable fixture proves that published assets follow the build allowlist,
// that local-test output strips the live form, and that bad arguments fail closed.
const assetFixture = await mkdtemp(path.join(temporaryRoot, 'landing-assets-'));
try
{
    for (const dir of ['build', 'src', 'locales']) await cp(dir, path.join(assetFixture, dir), { recursive: true });
    await cp('package.json', path.join(assetFixture, 'package.json'));
    const assetsDir = path.join(assetFixture, 'src/shared');
    const manifestFile = path.join(assetFixture, 'build/assets-manifest.json');
    const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
    await writeFile(path.join(assetsDir, 'asset-fixture.txt'), 'listed asset');
    await writeFile(manifestFile, JSON.stringify([...manifest, 'shared/asset-fixture.txt'].sort()));
    const run = (...args) => execFileSync(process.execPath, ['build/build.js', ...args], { cwd: assetFixture, stdio: 'pipe' });
    const artifact = path.join(assetFixture, 'bin');
    const contact = () => readFile(path.join(artifact, 'contact/index.html'), 'utf8');
    run('local-test');
    assert.equal(await readFile(path.join(artifact, 'assets/shared/asset-fixture.txt'), 'utf8'), 'listed asset');
    assert.doesNotMatch(await contact(), /action="\/api\//);
    run('production');
    assert.match(await contact(), /action="\/api\/contact" method="POST"/);
    await writeFile(path.join(assetsDir, 'unlisted.txt'), 'not allowlisted');
    assert.throws(() => run('local-test'), /Source files differ from the build allowlist/);
    await assert.rejects(access(artifact));
    await rm(path.join(assetsDir, 'unlisted.txt'));
    assert.throws(() => run('unknown'), /Choose production or local-test/);
    await assert.rejects(access(artifact));
    assert.throws(() => run('local-test', 'legacy'), /Unexpected build arguments/);
}
finally
{
    await rm(assetFixture, { recursive: true, force: true });
}

// Every registered language publishes the same pages under its prefix.
const pages = ['', 'contact/', 'legal/', 'about/', 'getting-started/', 'help/', ...navigation.storyRoutes.map(route => route + '/')];
const prefixes = languages.map(language => language.prefix);
const routes = languages.flatMap(({ id, prefix }) => pages.map(page => [prefix + page + 'index.html', id, '/' + prefix + page]));
const homepages = new Set(prefixes.map(prefix => prefix + 'index.html'));
const translators = await createTranslators(Object.fromEntries(await Promise.all(languages.map(async ({ id }) =>
    [id, JSON.parse(await readFile('locales/' + id + '.json', 'utf8'))]))));
const escapeHtml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
for (const mode of ['production', 'local-test'])
{
    execFileSync(process.execPath, ['build/build.js', mode]);
    const output = await files('bin');
    const sitemap = await readFile('bin/sitemap.xml', 'utf8');
    for (const [, , route] of routes) assert.ok(sitemap.includes('<loc>https://geneograph.com' + route + '</loc>'), 'Sitemap lists ' + route);
    assert.ok(!output.some(name => /(?:^|\/)LICENSE\.txt$/.test(name)), 'The landing publishes no license text of its own');
    const assets = JSON.parse(await readFile('build/assets-manifest.json', 'utf8'))
        .filter(source => mode === 'local-test' || !localTestOnly.includes(source)).map(publishedPath);
    const expected = [...assets, ...routes.map(route => route[0]), ...prefixes.map(prefix => prefix + '404.html'), 'sitemap.xml'];
    if (mode === 'local-test') expected.push('_headers', ...prefixes.map(prefix => prefix + 'design-system/index.html'));
    assert.deepEqual(output, expected.sort());
    // Every stylesheet url() points at a published file.
    for (const sheet of output.filter(name => name.endsWith('.css')))
    {
        const css = await readFile(path.join('bin', sheet), 'utf8');
        for (const [, url] of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g))
        {
            if (/^(?:data:|https?:|#)/.test(url)) continue;
            const target = path.posix.normalize(url.startsWith('/') ? url.slice(1) : path.posix.join(path.posix.dirname(sheet), url));
            assert.ok(output.includes(target), sheet + ' references missing ' + url);
        }
    }
    assert.ok(output.includes('sitemap.xml'));
    assert.doesNotMatch(await readFile('bin/sitemap.xml', 'utf8'), /design-system/);
    if (mode === 'local-test')
    {
        for (const locale of prefixes)
        {
            const showcase = await readFile('bin/' + locale + 'design-system/index.html', 'utf8');
            assert.match(showcase, /data-appearance-control/);
            assert.doesNotMatch(showcase, /data-motion-control/);
            assert.doesNotMatch(showcase, /<form\b|action="\/api\//);
        }
    }
    else
    {
        assert.ok(!output.some(name => name.includes('design-system/')));
        assert.ok(!output.includes('assets/showcase/showcase.css'));
    }
    for (const { id: language, prefix: locale } of languages)
    {
        const draft = await readFile('bin/' + locale + 'getting-started/index.html', 'utf8');
        assert.match(draft, /class="getting-started"/);
        assert.match(draft, /class="site-header editorial-header editorial-header--cover editorial-header--getting-started"/);
        assert.doesNotMatch(draft, /start-card__number|start-tour__action|start-text-link/);
        const startMain = draft.match(/<main id="main" class="getting-started">[\s\S]*?<\/main>/)?.[0];
        assert.ok(startMain);
        assert.equal((startMain.match(/class="start-intro__copy"/g) || []).length, 2);
        assert.match(startMain, /class="start-intro__aside">\s*<section class="start-tour"[\s\S]*?<aside class="start-notice"/);
        assert.equal((startMain.match(/class="start-tour__item"/g) || []).length, 2);
        assert.equal((startMain.match(/demo\.geneograph\.com\/\?lang=/g) || []).length, 1);
        assert.doesNotMatch(draft, /<style\b|\son[a-z]+\s*=|\sstyle\s*=/i);
        assert.equal((draft.match(/class="start-card start-card--/g) || []).length, 4);
        assert.equal((draft.match(/<details class="start-walkthrough">\s*<summary/g) || []).length, 4);
        assert.equal((draft.match(/<ol class="start-steps">/g) || []).length, 4);
        assert.equal((draft.match(/<li class="start-step">/g) || []).length, 17);
        assert.equal((draft.match(/<p class="start-question">/g) || []).length, 4);
        assert.doesNotMatch(draft, /<details[^>]* open|getting-started\/steps\/[^"]+\.webp"[^>]* alt=""/);
        for (const theme of ['light', 'dark'])
            assert.equal((draft.match(new RegExp('<img class="capture--' + theme + '" src="[^"]+' + (theme === 'dark' ? '-dark' : '\\d(?:-(?:ru|uk))?') + '\\.webp"', 'g')) || []).length, 17);
        for (const [, captures] of draft.matchAll(/getting-started\/steps\/[a-z]+-\d(?:-(ru|uk))?(?:-dark)?\.webp/g))
            assert.equal(captures || 'en', language);
        for (const slug of ['explore-a-family', 'follow-the-evidence', 'see-things-differently', 'bring-your-own-history'])
            assert.ok(draft.includes('assets/images/getting-started/' + slug + '.webp'));
        assert.doesNotMatch(draft, /Lorem ipsum/i);
        assert.match(draft, /demo\.geneograph\.com\/\?lang=/);
        assert.match(draft, /href="(?:\.\.\/)+.*getting-started\/"[^>]*lang=/);
        assert.ok(draft.includes('lang="' + language + '"'));
        for (const link of draft.matchAll(/\b(?:src|href)="([^"]+)"/g))
        {
            const value = link[1];
            if (/^(?:https:|mailto:|#)/.test(value)) continue;
            const target = value.split(/[?#]/)[0];
            if (target) await access(path.resolve('bin', locale, 'getting-started', target, target.endsWith('/') ? 'index.html' : ''));
        }
    }

    for (const [file, home] of prefixes.map(prefix => [prefix + '404.html', '/' + prefix]))
    {
        const errorPage = await readFile(path.join('bin', file), 'utf8');
        assert.ok(errorPage.includes('href="/assets/core/base.css"'));
        assert.ok(errorPage.includes('href="' + home + '"'));
        assert.ok(errorPage.includes('href="/assets/404/404.css"'));
        assert.match(errorPage, /<main class="not-found"[\s\S]*src="\/assets\/images\/getting-started\/see-things-differently\.webp"/);
        assert.match(errorPage, /class="editorial-navigation"/);
        assert.doesNotMatch(errorPage, /href="[^"]*\/whats-new\//);
    }

    assert.ok(!output.some(name => /(?:^|\/)(?:node_modules|locales|pages)\//.test(name)));
    assert.ok(!output.some(name => /(?:privacy|licenses|contact|legal)\.html$/.test(name)));
    for (const [file, language, route] of routes)
    {
        const html = await readFile(path.join('bin', file), 'utf8');
        assert.match(html, new RegExp('<html[^>]+lang="' + language + '"'));
        assert.ok(html.includes('rel="canonical" href="https://geneograph.com' + route + '"'));
        for (const { id } of languages) assert.ok(html.includes('hreflang="' + id + '"'), file + ' links ' + id);
        for (const { name, shortName } of languages)
            assert.equal(html.split(name + ' · ' + shortName).length - 1, 2, file + ' header and footer menus show ' + shortName);
        assert.ok(html.includes('<span>' + languages.find(item => item.id === language).shortName + '</span>'), file + ' current language code');
        if (html.includes('data-exhibition'))
        {
            const captures = html.match(/<img src="[^"]*assets\/images\/screenshots\/[^"]+/g);
            assert.equal(captures.length, 16, file + ' screenshots');
            const suffix = language === 'en' ? /\/[a-z]+-[a-z]+-(?:light|dark)\.webp$/ : new RegExp('-' + language + '-(?:light|dark)\\.webp$');
            for (const capture of captures) assert.match(capture, suffix, file + ' shows screenshots in its language');
        }
        assert.doesNotMatch(html, /{{|{%|node_modules\/|__GENEO_/);
        assert.doesNotMatch(html, /<style\b|\son[a-z]+\s*=|\sstyle\s*=/i);
        assert.doesNotMatch(html, /<script\b(?![^>]*\bsrc=)[^>]*>/i);
        assert.doesNotMatch(html, /github\.com\/geneograph-team\/geneograph-landing/);
        assert.match(html, /<main\b/);
        assert.match(html, /<meta name="description" content="[^"]{40,}">/, file + ' has a meta description');
        assert.match(html, /<meta property="og:title" content="[^"]+">/, file + ' has sharing tags');
        assert.equal(/assets\/home\/home\.(?:css|js)/.test(html), homepages.has(file), file + ' loads homepage assets only on the homepage');
        if (homepages.has(file))
        {
            const translate = translators[language];
            assert.ok(html.includes('<title>' + escapeHtml(translate('cover.seoTitle')) + '</title>'));
            assert.ok(html.includes('<meta name="description" content="' + escapeHtml(translate('cover.seoDescription')) + '">'));
            const longHeadlines = languages.find(item => item.id === language).longHeadlines;
            assert.equal(/<html[^>]* data-long-headlines/.test(html), longHeadlines, file + ' long-headline setting');
        }
        if (file.endsWith('legal/index.html'))
        {
            assert.doesNotMatch(html, /class="legal-license-list"|DOMPurify \d|PDF\.js \d|PixiJS \d/);
            assert.doesNotMatch(html, /No optional form integrations|Дополнительные интеграции форм не включены|Workers Static Assets|Quill and MapLibre|Quill и MapLibre/);
            assert.doesNotMatch(html, /The demo’s source code is available|Исходный код демоверсии доступен/);
            assert.match(html, /third-party-licenses\/map-styles-LICENSE\.md/);
            assert.match(html, /href="https:\/\/geneograph-team\.github\.io\/geneograph-prototype\/LICENSE\.txt"/);
            assert.ok(output.filter(name => name.startsWith('third-party-licenses/')).length === 1);
            assert.match(html, /geneograph-prototype\/THIRD-PARTY-NOTICES\.txt/);
        }
        assert.match(html, /assets\/core\/appearance\.js/);
        assert.match(html, /assets\/core\/palette\.css/);
        assert.doesNotMatch(html, /data-motion-control/);
        assert.match(html, /class="editorial-footer"/);
        assert.match(html, /class="editorial-footer__main"/);
        // Appearance lives only in the footer; both footer controls are disclosures like the header's.
        const headerHtml = html.match(/<header[\s\S]*?<\/header>/)?.[0];
        const footerHtml = html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
        assert.ok(headerHtml && footerHtml);
        assert.doesNotMatch(headerHtml, /data-appearance-option|editorial-appearance/);
        assert.match(footerHtml, /<details class="editorial-disclosure editorial-footer__control"><summary aria-label="[^"]+">[\s\S]*?<\/summary><div class="editorial-dropdown language-options">/);
        assert.match(footerHtml, /<details class="editorial-disclosure editorial-footer__control editorial-appearance">/);
        assert.doesNotMatch(footerHtml, /<select/);
        for (const mode of ['system', 'light', 'dark'])
            assert.match(footerHtml, new RegExp('data-mode="' + mode + '"><svg[^>]*>[\\s\\S]*?</svg><span>[^<]+</span></span>'));
        if (mode === 'local-test') assert.match(html, /class="editorial-footer__planned" aria-disabled="true"/);
        else assert.doesNotMatch(html, /class="editorial-footer__planned"/);
        assert.match(html, /data-header-panel/);
        assert.match(html, /class="site-header editorial-header/);
        assert.match(html, /class="editorial-dropdown language-options"/);
        assert.match(html, /class="editorial-navigation"/);
        assert.match(html, /class="editorial-mobile-art"/);
        const productMenu = html.match(/class="editorial-dropdown__links">([\s\S]*?)<\/div>/)?.[1];
        assert.equal((productMenu.match(/<a /g) || []).length, 1 + navigation.stories.length, file + ' Product menu');
        assert.match(productMenu, /href="[^"]*#workspace"/);
        for (const route of navigation.storyRoutes) assert.ok(productMenu.includes(route + '/"') || file.endsWith(route + '/index.html'), file + ' Product menu links to ' + route);
        for (const preference of ['system', 'light', 'dark'])
            assert.ok(html.includes('data-appearance-option="' + preference + '"'));
        const preferences = html.match(/class="editorial-dropdown editorial-preferences">([\s\S]*?)<\/div>/)?.[1];
        assert.ok(preferences);
        assert.doesNotMatch(preferences, /<select/);
        assert.match(html, /class="editorial-direct" href="(?:[^"]*about|\.)\/"/);
        assert.doesNotMatch(html, /editorial-preview-link|navigation\.resources/);
        assert.doesNotMatch(html, /class="editorial-direct" href="[^"]*#discover"/);
        assert.match(html, /class="editorial-direct" href="(?:[^"]*help|\.)\/"/);
        assert.doesNotMatch(html, /href="[^"]*whats-new\//);
        assert.doesNotMatch(html, /href="[^"]*index\.html/, file + ' links to page addresses that do not redirect');
        assert.match(html, /assets\/shared\/header\.js/);
        assert.match(html, /demo\.geneograph\.com\/\?lang=/);
        if (mode === 'production')
        {
            assert.match(html, /<script src="[^"]*core\/analytics\.js" data-analytics="[a-f0-9]{32}" defer><\/script>/);
            assert.doesNotMatch(html, /data-analytics-allow|data-analytics-withdraw/);
        }
        else
        {
            assert.doesNotMatch(html, /data-analytics=|core\/analytics\.js/);
        }
        if (file.endsWith('help/index.html'))
        {
            assert.match(html, /class="site-header editorial-header editorial-header--cover editorial-header--help"/);
            const faq = html.match(/<main id="main" class="help-page">[\s\S]*?<\/main>/)?.[0];
            assert.ok(faq);
            assert.equal((faq.match(/class="help-category"/g) || []).length, 5);
            assert.equal((faq.match(/<details class="help-question">/g) || []).length, 22);
            assert.equal((faq.match(/<summary>/g) || []).length, 22);
            for (const id of ['about-geneograph', 'availability', 'product-vision', 'your-data', 'community'])
            {
                assert.ok(faq.includes('href="#' + id + '"'));
                assert.ok(faq.includes('id="' + id + '"'));
            }
            assert.match(faq, /GEDCOM 5\.5\.1/);
            assert.match(faq, /Windows (?:and|и|і) macOS/);
            assert.doesNotMatch(faq, /Linux/);
            assert.match(faq, /href="[^"]*getting-started\/"/);
            assert.match(faq, /href="[^"]*contact\/"/);
            assert.doesNotMatch(faq, /Lorem ipsum|<form\b|<script\b/);
            const localeLinks = [...html.matchAll(/href="([^"]*)" (?:data-language-link )?lang="(?:en|ru|uk)"/g)];
            assert.ok(localeLinks.length >= 4);
            for (const link of localeLinks) assert.match(link[1], /help\/$|^\.\/$/);
        }
        if (file.endsWith('about/index.html'))
        {
            assert.match(html, /class="site-header editorial-header editorial-header--about"/);
            assert.match(html, /class="about-page"/);
            assert.match(html, /class="about-principles__lead"/);
            assert.match(html, /<\/div>\s*<p class="about-pullquote">/);
            assert.match(html, /<\/div>\s*<div class="about-vision__actions">/);
            assert.match(html, /id="about-title"[^>]*>[^<]+<em>[^<]+<\/em>/);
            assert.equal((html.match(/data-shard="/g) || []).length, 19);
            assert.match(html, /href="(?:\.\.\/)*assets\/images\/about\/about-research\.webp"/);
            assert.equal((html.match(/<use href="#about-master"/g) || []).length, 20);
            assert.match(html, /id="origins"/);
            assert.match(html, /id="philosophy"/);
            assert.match(html, /id="vision"/);
            assert.match(html, /assets\/about\/about\.js/);
            assert.match(html, /class="about-vision__primary" href="https:\/\/demo\.geneograph\.com\/\?lang=/);
            assert.match(html, /class="about-vision__secondary" href="[^"]*\/#early-access"/);
            assert.match(html, /class="editorial-direct" href="\.\/" aria-current="page"/);
            assert.doesNotMatch(html, /<form\b/);
            const localeLinks = [...html.matchAll(/href="([^"]*)" (?:data-language-link )?lang="(?:en|ru|uk)"/g)];
            assert.ok(localeLinks.length >= 4);
            for (const link of localeLinks) assert.match(link[1], /about\/$|^\.\/$/);
        }
        const story = navigation.storyRoutes.find(route => file.endsWith(route + '/index.html'));
        if (story)
        {
            const main = html.match(/<main id="main" class="story story--[a-z]+">[\s\S]*?<\/main>/)?.[0];
            assert.ok(main);
            assert.equal((main.match(/<h1>/g) || []).length, 1);
            assert.equal((main.match(/fetchpriority="high"/g) || []).length, story === 'organize-genealogy-research' ? 0 : 1);
            for (const route of navigation.storyRoutes) assert.equal(main.includes(route + '/"'), route !== story, file + ' links to the other stories');
            for (const [image] of main.matchAll(/<img [^>]*>/g)) assert.match(image, / width="\d+" height="\d+" alt="/);
            assert.match(html, /<dialog class="viewer" data-viewer aria-label="[^"]+">/);
            const localeLinks = [...html.matchAll(/href="([^"]*)" (?:data-language-link )?lang="(?:en|ru|uk)"/g)];
            assert.ok(localeLinks.length >= 4);
            for (const link of localeLinks) assert.ok(link[1].endsWith(story + '/') || link[1] === './', file + ' language links stay on the page');
        }
        if (file.endsWith('contact/index.html'))
        {
            assert.match(html, /editorial-header--contact/);
            assert.match(html, /class="contact-main contact-main--editorial"/);
            assert.match(html, /class="contact-heading"/);
            assert.match(html, /assets\/contact\/contact\.css/);
            assert.equal((html.match(/<form\b/g) || []).length, 1);
            const contactForm = html.match(/<form\b[^>]*id="contact-form"[\s\S]*?<\/form>/)?.[0];
            assert.ok(contactForm);
            assert.doesNotMatch(contactForm, /<p role="status">/);
            assert.match(contactForm, /<select id="contact-subject" name="subject" required/);
            assert.equal((contactForm.match(/<option>[^<]+<\/option>/g) || []).length, 6);
            if (mode === 'local-test')
            {
                assert.match(contactForm, /action="#" method="GET" data-simulated/);
                assert.match(contactForm, /type="submit" disabled/);
            }
        }
        if (file.endsWith('legal/index.html'))
        {
            assert.match(html, /editorial-header--legal/);
            assert.match(html, /class="privacy-main privacy-main--editorial"/);
            assert.match(html, /class="legal-layout"/);
            assert.match(html, /class="legal-nav"[^>]*>[\s\S]*?href="#privacy"[\s\S]*?href="#licenses"/);
            assert.match(html, /class="legal-content"/);
            assert.match(html, /assets\/legal\/legal\.css/);
            assert.doesNotMatch(html, /\/fonts\//);
            const footer = html.match(/<footer class="editorial-footer"[^>]*>[\s\S]*?<\/footer>/)?.[0];
            assert.ok(footer);
            assert.ok(footer.includes('href="#privacy"'));
            assert.ok(footer.includes('href="#licenses"'));
        }
        if (file.endsWith('legal/index.html') || file.endsWith('contact/index.html'))
            assert.match(html, /href="[^"]*\/#discover"/);
        if (homepages.has(file))
        {
            // The homepage must use fragment-only navigation: / and the prefixed homepages
            // must not navigate to their own address before scrolling.
            const header = html.match(/<header class="site-header editorial-header[^>]*>[\s\S]*?<\/header>/)?.[0];
            const footer = html.match(/<footer class="editorial-footer"[^>]*>[\s\S]*?<\/footer>/)?.[0];
            assert.ok(header && footer);
            for (const id of ['top', 'workspace'])
                assert.ok(header.includes('href="#' + id + '"'), 'Missing header fragment ' + id);
            // Not in the menu, but existing links to these panels keep working.
            for (const id of ['build', 'organize', 'connect', 'geneograph'])
                assert.ok(html.includes('id="' + id + '"'), 'Missing homepage section ' + id);
            assert.deepEqual([...header.matchAll(/class="editorial-direct" href="(?:(?:ru|uk)\/)?([^"]*)"/g)].map(match => match[1]), ['about/', 'getting-started/', 'help/']);
            for (const id of ['top', 'workspace', 'discover', 'early-access'])
                assert.ok(footer.includes('href="#' + id + '"'), 'Missing footer fragment ' + id);
            assert.doesNotMatch(header + footer, /href="[^"#]+#(?:top|workspace|build|organize|connect|geneograph|discover|early-access)"/);
            assert.match(html, /class="hero cover"/);
            assert.match(html, /class="cover__glass"/);
            assert.match(html, /class="thread"/);
            assert.match(html, /id="thread-title"[^>]*>[^<]+<em>[^<]+<\/em>/);
            assert.equal((html.match(/id="thread-route" pathLength="1"/g) || []).length, 1);
            assert.equal((html.match(/<use class="thread__strand thread__strand--[a-z]+" href="#thread-route"\/>/g) || []).length, 8);
            assert.match(html, /<mask id="thread-depth"/);
            assert.match(html, /class="thread"[^>]*>\s*<div class="thread__band">/);
            assert.ok(output.includes('assets/images/home/thread-art.webp'));
            assert.match(html, /class="thread__footer-rule"/);
            assert.match(html, /class="thread__message">[^<]+<\/p>/);
            assert.equal((html.match(/class="thread__message"/g) || []).length, 1);
            assert.match(html, /class="thread__footer" aria-hidden="true">\s*<span class="thread__footer-rule"/);
            assert.match(html, /assets\/home\/home\.css/);
            assert.match(html, /assets\/images\/home\/cover-art\.webp/);
            for (const id of ['build', 'organize', 'connect', 'geneograph'])
                assert.match(html, new RegExp('id="' + id + '" class="exhibition__stage"'));
            assert.equal((html.match(/data-view-capture/g) || []).length, 16);
            assert.equal((html.match(/class="spread-caption"><span class="capture-touch-hint">[^<]+<\/span>[^<]+<\/figcaption>/g) || []).length, 4);
            assert.doesNotMatch(html, /class="exhibition-note"/);
            assert.match(html, /<dialog class="capture-dialog"/);
            const discover = html.match(/<section class="discover"[^>]*>[\s\S]*?<\/section>/)?.[0];
            assert.ok(discover);
            assert.deepEqual(output.filter(name => name.includes('images/discovery/')).sort(), ['installation-base', 'map-mount', 'marriage-record', 'marriage-record-ru', 'marriage-record-uk', 'note-paper', 'photo-back', 'photo-back-ru', 'photo-back-uk', 'photo-mount', 'shop-photo', 'yard-map'].map(name => 'assets/images/discovery/' + name + '.webp').sort());
            const papers = [...discover.matchAll(/discovery\/((?:marriage-record|photo-back)[^"]*)\.webp/g)].map(match => match[1]);
            assert.deepEqual(papers, ['marriage-record', 'photo-back'].map(name => language === 'en' ? name : name + '-' + language), 'The handwriting follows the page language');
            for (const [image] of discover.matchAll(/<img[^>]*>/g))
                assert.match(image, /src="(?:\.\.\/)*assets\/images\/[^"]+" width="\d+" height="\d+" alt="[^"]*".*loading="lazy" decoding="async"/);
            // Until the script runs, the items are inert and every clue is readable in flow.
            assert.deepEqual([...discover.matchAll(/data-clue="([^"]+)" aria-label="[^"]+" disabled/g)].map(match => match[1]), ['record', 'photo', 'place', 'note']);
            assert.deepEqual([...discover.matchAll(/data-clue-text="([^"]+)">/g)].map(match => match[1]), ['photo', 'back', 'record', 'place', 'note']);
            assert.deepEqual([...discover.matchAll(/data-clue-text="([^"]+)" hidden>/g)].map(match => match[1]), ['photoAgain', 'photoLikely']);
            assert.equal((discover.match(/data-reason-/g) || []).length, 8);
            assert.match(discover, /<dialog class="clue-viewer"[^>]*aria-labelledby="clue-photo"/);
            assert.match(html, /cover-art-1200\.webp 1200w, [^"]*cover-art-1800\.webp 1800w, [^"]*cover-art\.webp 2172w" sizes="\(max-width: 600px\) 147vw, 2172px"/);
            const practice = html.match(/<section class="perspective"[^>]*>[\s\S]*?<\/section>/)?.[0];
            assert.ok(practice);
            assert.match(practice, /id="practice"/);
            // A quiet editorial spread separates the two interactive sections.
            assert.ok(html.indexOf('class="product') < html.indexOf(practice) && html.indexOf(practice) < html.indexOf(discover));
            assert.match(practice, /class="perspective__figure"/);
            assert.match(practice, /<img[^>]*src="(?:\.\.\/)*\/?assets\/images\/home\/geneograph-prism-of-history\.webp"[^>]*alt="[^"]+"/);
            assert.match(practice, /id="perspective-title"[^>]*>[^<]+<em>[^<]+<\/em>/);
            assert.doesNotMatch(practice, /<figcaption|<a\b|<button\b/);
            const invitation = html.match(/<section class="invitation"[^>]*>[\s\S]*?<\/section>/)?.[0];
            assert.ok(invitation);
            assert.match(invitation, /class="invitation__art"/);
            assert.match(invitation, /class="invitation__heading"/);
            assert.match(invitation, /class="invitation__paths"/);
            assert.match(invitation, /class="invitation__expectations"/);
            assert.match(invitation, /class="invite-primary" href="https:\/\/demo\.geneograph\.com\/\?lang=/);
            assert.match(invitation, /<section class="invitation" id="early-access"[^>]*tabindex="-1"/);
            assert.match(invitation, /class="invitation__inner" id="demo"/);
            assert.match(invitation, /class="invitation__group"/);
            assert.match(html, /<section class="product" id="workspace"[^>]*tabindex="-1"/);
            assert.match(html, /<section class="discover" id="discover"[^>]*tabindex="-1"/);
            assert.equal((invitation.match(/<form\b/g) || []).length, 1);
            assert.match(invitation, /id="research-email"[^>]*aria-describedby="research-privacy"/);
            assert.match(invitation, /id="research-privacy"/);
            assert.doesNotMatch(invitation, /Design preview|closing-preview-note|invite-preview|<p role="status">/);
            if (mode === 'local-test')
            {
                assert.match(invitation, /action="#" method="GET" data-simulated/);
                assert.match(invitation, /type="submit" disabled/);
            }
            assert.match(html, /class="exhibit-number">01</);
            assert.match(html, /class="exhibit-number">04</);
        }

        if (mode === 'local-test')
            assert.doesNotMatch(html, /action="\/api\//);
        for (const match of [...html.matchAll(/\b(?:href|src)="([^"]+)"/g), ...[...html.matchAll(/\bsrcset="([^"]+)"/g)].flatMap(set => set[1].split(',').map(candidate => [, candidate.trim().split(/\s+/)[0]]))])
        {
            const value = match[1].replaceAll('&amp;', '&');
            if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) continue;
            const relative = decodeURIComponent(value.split(/[?#]/)[0]).replace(/\/$/, '/index.html');
            if (!relative)
            {
                const hash = value.split('#')[1];
                if (hash) assert.ok(html.includes('id="' + decodeURIComponent(hash) + '"'), 'Missing local anchor ' + hash);
                continue;
            }
            const target = relative.startsWith('/')
                ? path.join('bin', relative.slice(1))
                : path.resolve('bin', path.dirname(file), relative);
            assert.ok(path.resolve(target).startsWith(path.resolve('bin') + path.sep));
            const destination = await readFile(target);
            const hash = value.split('#')[1];
            if (hash && target.endsWith('.html'))
                assert.ok(destination.toString('utf8').includes('id="' + decodeURIComponent(hash) + '"'), 'Missing anchor ' + hash);
        }
    }
    const handler = await readFile('bin/assets/shared/forms.js', 'utf8');
    if (mode === 'local-test')
    {
        assert.match(handler, /data-simulated/);
        assert.match(handler, /@example\.invalid/);
        assert.match(await readFile('bin/_headers', 'utf8'), /noindex/);
    }
    else
    {
        assert.match(handler, /fetch\s*\(/);
        assert.match(await readFile('bin/contact/index.html', 'utf8'), /action="\/api\/contact" method="POST"/);
        assert.match(await readFile('bin/index.html', 'utf8'), /action="\/api\/early-access" method="POST"/);
        for (const name of output.filter(file => file.endsWith('.html')))
            assert.doesNotMatch(await readFile(path.join('bin', name), 'utf8'), /data-simulated|type="submit" disabled/, name + ' has no simulated form');
        assert.ok(!output.includes('_headers'));
    }
}
console.log('Localized routes, metadata, assets, license and form isolation passed');
