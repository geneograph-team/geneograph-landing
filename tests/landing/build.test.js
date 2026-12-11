import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, rm, mkdir, mkdtemp, cp, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { productionEdition, selectEdition } from '../../build/site-edition.js';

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

assert.equal(selectEdition('production'), productionEdition);
assert.equal(selectEdition('local-test'), 'redesign');
assert.throws(() => selectEdition('production', 'unknown'));
assert.throws(() => selectEdition('unknown', 'legacy'));

// A disposable draft proves that the edition gate changes both template output
// and asset inclusion, and that switching back removes stale redesign output.
const editionFixture = await mkdtemp(path.join(temporaryRoot, 'landing-edition-'));
try
{
    for (const dir of ['build', 'src']) await cp(dir, path.join(editionFixture, dir), { recursive: true });
    for (const file of ['package.json', 'LICENSE.txt']) await cp(file, path.join(editionFixture, file));
    const assetsDir = path.join(editionFixture, 'build/redesign/assets');
    await mkdir(assetsDir, { recursive: true });
    const manifestFile = path.join(editionFixture, 'build/redesign/assets-manifest.json');
    const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
    await writeFile(path.join(assetsDir, 'edition-fixture.txt'), 'redesign only');
    await writeFile(manifestFile, JSON.stringify([...manifest, 'edition-fixture.txt'].sort()));
    const template = path.join(editionFixture, 'build/pages/contact.njk');
    const original = await readFile(template, 'utf8');
    assert.ok(original.includes('{% block body %}'));
    await writeFile(template, original.replace('{% block body %}', "{% block body %}{% if siteEdition == 'redesign' %}<p>edition-fixture-marker</p>{% endif %}"));
    const run = (...args) => execFileSync(process.execPath, ['build/build.js', ...args], { cwd: editionFixture, stdio: 'pipe' });
    const artifact = path.join(editionFixture, 'bin');
    const contact = () => readFile(path.join(artifact, 'contact/index.html'), 'utf8');
    const draftAsset = path.join(artifact, 'redesign/edition-fixture.txt');
    run('local-test');
    assert.match(await contact(), /edition-fixture-marker/);
    assert.equal(await readFile(draftAsset, 'utf8'), 'redesign only');
    assert.doesNotMatch(await contact(), /api\.web3forms\.com\/submit|name="access_key"/);
    run('local-test', 'legacy');
    assert.doesNotMatch(await contact(), /edition-fixture-marker/);
    await assert.rejects(access(draftAsset));
    run('production');
    assert.equal((await contact()).includes('edition-fixture-marker'), productionEdition === 'redesign');
    assert.match(await contact(), /api\.web3forms\.com\/submit/);
    run('production', 'redesign');
    assert.match(await contact(), /edition-fixture-marker/);
    await writeFile(path.join(assetsDir, 'unlisted.txt'), 'not allowlisted');
    assert.throws(() => run('local-test', 'redesign'), /Redesign assets differ from the build allowlist/);
    await assert.rejects(access(artifact));
    run('local-test', 'legacy');
    await assert.rejects(access(draftAsset));
    assert.throws(() => run('local-test', 'unknown'), /Choose legacy or redesign/);
    await assert.rejects(access(artifact));
}
finally
{
    await rm(editionFixture, { recursive: true, force: true });
}

const legacyRoutes = [
    ['index.html', 'en', '/'], ['contact/index.html', 'en', '/contact/'],
    ['legal/index.html', 'en', '/legal/'], ['ru/index.html', 'ru', '/ru/'],
    ['ru/contact/index.html', 'ru', '/ru/contact/'], ['ru/legal/index.html', 'ru', '/ru/legal/']
];
const productionKeys = new Set();
for (const [mode, edition] of [['production', 'legacy'], ['production', 'redesign'], ['local-test', 'legacy'], ['local-test', 'redesign']])
{
    execFileSync(process.execPath, ['build/build.js', mode, edition]);
    const output = await files('bin');
    const routes = edition === 'redesign' ? [...legacyRoutes, ['about/index.html', 'en', '/about/'], ['ru/about/index.html', 'ru', '/ru/about/'], ['getting-started/index.html', 'en', '/getting-started/'], ['ru/getting-started/index.html', 'ru', '/ru/getting-started/'], ['help/index.html', 'en', '/help/'], ['ru/help/index.html', 'ru', '/ru/help/']] : legacyRoutes;
    const sitemap = await readFile('bin/sitemap.xml', 'utf8');
    assert.equal(sitemap.includes('https://geneograph.com/about/'), edition === 'redesign');
    assert.equal(sitemap.includes('https://geneograph.com/ru/about/'), edition === 'redesign');
    assert.deepEqual(await readFile('bin/LICENSE.txt'), await readFile('LICENSE.txt'));
    const assets = JSON.parse(await readFile('build/assets-manifest.json', 'utf8'));
    const expected = [...assets, ...routes.map(route => route[0]), '404.html', 'ru/404.html', 'sitemap.xml', '_redirects'];
    if (edition === 'redesign')
    {
        const redesign = JSON.parse(await readFile('build/redesign/assets-manifest.json', 'utf8'));
        expected.push(...redesign.map(name => 'redesign/' + name));
    }
    if (mode === 'local-test') expected.push('_headers');
    if (mode === 'local-test' && edition === 'redesign') expected.push('design-system/index.html', 'ru/design-system/index.html', 'redesign/showcase.css');
    assert.deepEqual(output, expected.sort());
    assert.ok(output.includes('sitemap.xml'));
    assert.doesNotMatch(await readFile('bin/sitemap.xml', 'utf8'), /design-system/);
    assert.equal(sitemap.includes('https://geneograph.com/getting-started/'), edition === 'redesign');
    assert.equal(sitemap.includes('https://geneograph.com/ru/getting-started/'), edition === 'redesign');
    assert.equal(sitemap.includes('https://geneograph.com/help/'), edition === 'redesign');
    assert.equal(sitemap.includes('https://geneograph.com/ru/help/'), edition === 'redesign');
    if (mode === 'local-test' && edition === 'redesign')
    {
        for (const locale of ['', 'ru/'])
        {
            const showcase = await readFile('bin/' + locale + 'design-system/index.html', 'utf8');
            assert.match(showcase, /data-appearance-control/);
            assert.doesNotMatch(showcase, /data-motion-control/);
            assert.doesNotMatch(showcase, /<form\b|api\.web3forms\.com|name="access_key"/);

        }
    }
    else { assert.ok(!output.some(name => name.includes('design-system/'))); assert.ok(!output.includes('redesign/showcase.css')); }
    if (edition === 'redesign')
    {
        for (const locale of ['', 'ru/'])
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
            assert.equal((startMain.match(/geneograph-prototype\/\?lang=/g) || []).length, 1);
            assert.doesNotMatch(draft, /<style\b|\son[a-z]+\s*=|\sstyle\s*=/i);
            assert.equal((draft.match(/class="start-card start-card--/g) || []).length, 4);
            assert.equal((draft.match(/<p class="start-walkthrough">/g) || []).length, 4);
            assert.doesNotMatch(draft, /start-capture|<details class="start-walkthrough"/);
            for (const slug of ['explore-a-family', 'follow-the-evidence', 'see-things-differently', 'bring-your-own-history'])
                assert.ok(draft.includes('redesign/' + slug + '.webp'));
            assert.doesNotMatch(draft, /Lorem ipsum/i);
            assert.match(draft, /geneograph-prototype\/\?lang=/);
            assert.match(draft, /href="(?:\.\.\/)+.*getting-started\/index\.html"[^>]*lang=/);
            assert.ok(draft.includes('lang="' + (locale ? 'ru' : 'en') + '"'));
            for (const link of draft.matchAll(/\b(?:src|href)="([^"]+)"/g))
            {
                const value = link[1];
                if (/^(?:https:|mailto:|#)/.test(value)) continue;
                const target = value.split(/[?#]/)[0];
                if (target) await access(path.resolve('bin', locale, 'getting-started', target));
            }
        }
    }
    else
    {
        assert.ok(!output.some(name => name.includes('getting-started/')));
        assert.ok(!output.includes('redesign/getting-started.css'));
        assert.ok(!output.some(name => name.includes('help/')));
        assert.ok(!output.includes('redesign/help.css'));
    }

    assert.ok(output.includes('404.html') && output.includes('ru/404.html'));
    const redirects = await readFile('bin/_redirects', 'utf8');
    assert.match(redirects, /^\/legal\.html \/legal\/ 301$/m);
    assert.match(redirects, /^\/ru\/legal\.html \/ru\/legal\/ 301$/m);
    for (const [file, home] of [['404.html', '/'], ['ru/404.html', '/ru/']])
    {
        const errorPage = await readFile(path.join('bin', file), 'utf8');
        assert.ok(errorPage.includes('href="/Main.css"'));
        assert.ok(errorPage.includes('href="' + home + '"'));
        if (edition === 'redesign')
        {
            assert.match(errorPage, /class="editorial-navigation"/);
            assert.doesNotMatch(errorPage, /href="[^"]*\/whats-new\/index\.html"/);
        }
    }

    assert.ok(!output.some(name => /(?:^|\/)(?:node_modules|locales|pages)\//.test(name)));
    assert.ok(!output.some(name => /(?:privacy|licenses|contact|legal)\.html$/.test(name)));
    for (const [file, language, route] of routes)
    {
        const html = await readFile(path.join('bin', file), 'utf8');
        assert.match(html, new RegExp('<html[^>]+lang="' + language + '"'));
        assert.ok(html.includes('rel="canonical" href="https://geneograph.com' + route + '"'));
        assert.ok(html.includes('hreflang="en"') && html.includes('hreflang="ru"'));
        assert.doesNotMatch(html, /{{|{%|node_modules\/|__GENEO_/);
        assert.doesNotMatch(html, /<style\b|\son[a-z]+\s*=|\sstyle\s*=/i);
        assert.doesNotMatch(html, /<script\b(?![^>]*\bsrc=)[^>]*>/i);
        assert.match(html, /<main\b/);
        if (file === 'index.html' || file === 'ru/index.html')
        {
            const title = edition === 'redesign'
                ? (language === 'en' ? 'GeneoGraph — The Art of Discovery' : 'GeneoGraph — Искусство открывать')
                : (language === 'en' ? 'GeneoGraph - One connected genealogy research workspace' : 'GeneoGraph - единое пространство для генеалогических исследований');
            assert.ok(html.includes('<title>' + title + '</title>'));
            if (edition === 'redesign')
            {
                const description = language === 'en'
                    ? "Discover your family history with GeneoGraph — an intuitive, creative workspace for exploring people, memories and connections."
                    : "Откройте историю своей семьи с GeneoGraph — удобным пространством для творчества, изучения семейных связей и сохранения воспоминаний.";
                assert.ok(html.includes('<meta name="description" content="' + description + '">'));
            }
        }
        if (file.endsWith('legal/index.html'))
        {
            assert.doesNotMatch(html, /class="legal-license-list"|DOMPurify \d|PDF\.js \d|PixiJS \d/);
            assert.doesNotMatch(html, /No optional form integrations|Дополнительные интеграции форм не включены|Workers Static Assets|Quill and MapLibre|Quill и MapLibre/);
            assert.doesNotMatch(html, /The demo’s source code is available|Исходный код демоверсии доступен/);
            assert.match(html, /third-party-licenses\/map-styles-LICENSE\.md/);
            assert.ok(output.filter(name => name.startsWith('third-party-licenses/')).length === 1);
            assert.match(html, /geneograph-prototype\/THIRD-PARTY-NOTICES\.txt/);
        }
        if (edition === 'redesign')
        {
            assert.match(html, /redesign\/appearance\.js/);
            assert.match(html, /redesign\/palette\.css/);
            assert.match(html, /data-appearance-control/);
            assert.doesNotMatch(html, /data-motion-control/);
            assert.match(html, /class="editorial-footer"/);
            assert.match(html, /class="editorial-footer__main"/);
            assert.match(html, /data-footer-language-links/);
            assert.match(html, /data-footer-language-control hidden/);
            assert.match(html, /data-footer-language aria-label=/);
            assert.match(html, /class="editorial-footer__appearance"|class="editorial-footer__select editorial-footer__appearance"/);
            if (mode === 'local-test') assert.match(html, /class="editorial-footer__planned" aria-disabled="true"/);
            else assert.doesNotMatch(html, /class="editorial-footer__planned"/);
            assert.match(html, /data-header-panel/);
            assert.match(html, /class="site-header editorial-header/);
            assert.match(html, /class="editorial-dropdown language-options"/);
            assert.match(html, /class="editorial-navigation"/);
            assert.match(html, /class="editorial-mobile-art"/);
            assert.match(html, /class="editorial-dropdown__overview"/);
            assert.match(html, /data-mode="system"/);
            assert.match(html, /data-mode="light"/);
            assert.match(html, /data-mode="dark"/);
            for (const preference of ['system', 'light', 'dark'])
                assert.ok(html.includes('data-appearance-option="' + preference + '"'));
            const preferences = html.match(/class="editorial-dropdown editorial-preferences">([\s\S]*?)<\/div>/)?.[1];
            assert.ok(preferences);
            assert.doesNotMatch(preferences, /<select/);
            assert.match(html, /class="editorial-direct" href="(?:[^"]*about\/)?index\.html"/);
            if (mode === 'local-test')
                assert.match(html, /class="editorial-preview-link" aria-disabled="true"/);
            else
                assert.doesNotMatch(html, /editorial-preview-link/);
            assert.doesNotMatch(html, /href="[^"]*\/whats-new\/index\.html"/);
            assert.match(html, /redesign\/header\.js/);
            assert.match(html, /geneograph-prototype\/\?lang=/);
            for (const anchor of ['workspace', 'build', 'organize', 'connect', 'geneograph']) assert.ok(html.includes('#' + anchor));
            if (file.endsWith('help/index.html'))
            {
                assert.match(html, /class="site-header editorial-header editorial-header--cover editorial-header--help"/);
                const faq = html.match(/<main id="main" class="help-page">[\s\S]*?<\/main>/)?.[0];
                assert.ok(faq);
                assert.equal((faq.match(/class="help-category"/g) || []).length, 5);
                assert.equal((faq.match(/<details class="help-question">/g) || []).length, 20);
                assert.equal((faq.match(/<summary>/g) || []).length, 20);
                for (const id of ['about-geneograph', 'availability', 'product-vision', 'your-data', 'community'])
                {
                    assert.ok(faq.includes('href="#' + id + '"'));
                    assert.ok(faq.includes('id="' + id + '"'));
                }
                assert.match(faq, /GEDCOM 5\.5\.1/);
                assert.match(faq, /Windows, macOS/);
                assert.match(faq, /getting-started\/index\.html/);
                assert.match(faq, /contact\/index\.html/);
                assert.doesNotMatch(faq, /Lorem ipsum|<form\b|<script\b/);
                const localeLinks = [...html.matchAll(/href="([^"]*)" (?:data-language-link )?lang="(?:en|ru)"/g)];
                assert.ok(localeLinks.length >= 4);
                for (const link of localeLinks) assert.match(link[1], /help\/index\.html|^index\.html$/);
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
                assert.match(html, /href="(?:\.\.\/)*redesign\/about-research\.webp"/);
                assert.equal((html.match(/<use href="#about-master"/g) || []).length, 20);
                assert.match(html, /id="origins"/);
                assert.match(html, /id="philosophy"/);
                assert.match(html, /id="vision"/);
                assert.match(html, /redesign\/about\.js/);
                assert.match(html, /class="about-vision__primary" href="https:\/\/geneograph-team\.github\.io\/geneograph-prototype\/\?lang=/);
                assert.match(html, /class="about-vision__secondary" href="[^"]*index\.html#research-group"/);
                assert.match(html, /class="editorial-direct" href="index\.html" aria-current="page"/);
                assert.doesNotMatch(html, /<form\b/);
                const localeLinks = [...html.matchAll(/href="([^"]*)" (?:data-language-link )?lang="(?:en|ru)"/g)];
                assert.ok(localeLinks.length >= 4);
                for (const link of localeLinks) assert.match(link[1], /about\/index\.html|^index\.html$/);
            }
            if (file.endsWith('contact/index.html'))
            {
                assert.match(html, /editorial-header--contact/);
                assert.match(html, /class="contact-main contact-main--editorial"/);
                assert.match(html, /class="contact-heading"/);
                assert.match(html, /redesign\/supporting\.css/);
                assert.equal((html.match(/<form\b/g) || []).length, 1);
                const contactForm = html.match(/<form\b[^>]*id="contact-form"[\s\S]*?<\/form>/)?.[0];
                assert.ok(contactForm);
                assert.doesNotMatch(contactForm, /<p role="status">/);
                if (mode === 'local-test')
                {
                    assert.match(contactForm, /action="#" method="GET"/);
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
                assert.match(html, /redesign\/supporting\.css/);
                assert.match(html, /OFL-EBGaramond\.txt/);
                const footer = html.match(/<footer class="editorial-footer"[^>]*>[\s\S]*?<\/footer>/)?.[0];
                assert.ok(footer);
                assert.ok(footer.includes('href="#privacy"'));
                assert.ok(footer.includes('href="#licenses"'));
            }
            if (file.endsWith('legal/index.html') || file.endsWith('contact/index.html'))
                assert.match(html, /href="[^"]*index\.html#discover"/);
            if (file === 'index.html' || file === 'ru/index.html')
            {
                // The homepage must use fragment-only navigation: / and /ru/
                // must not reload via an index.html alias before scrolling.
                const header = html.match(/<header class="site-header editorial-header[^>]*>[\s\S]*?<\/header>/)?.[0];
                const footer = html.match(/<footer class="editorial-footer"[^>]*>[\s\S]*?<\/footer>/)?.[0];
                assert.ok(header && footer);
                for (const id of ['top', 'workspace', 'build', 'organize', 'connect', 'geneograph'])
                    assert.ok(header.includes('href="#' + id + '"'), 'Missing header fragment ' + id);
                assert.match(header, /class="editorial-direct" href="#workspace"/);
                assert.match(header, /class="editorial-direct" href="(?:ru\/)?getting-started\/index\.html"/);
                for (const id of ['top', 'workspace', 'discover', 'research-group'])
                    assert.ok(footer.includes('href="#' + id + '"'), 'Missing footer fragment ' + id);
                assert.doesNotMatch(header + footer, /href="[^"]+index\.html#(?:top|workspace|build|organize|connect|geneograph|discover|research-group)"/);
                assert.match(html, /class="hero cover"/);
                assert.match(html, /class="cover__glass"/);
                assert.match(html, /class="thread"/);
                assert.match(html, /id="thread-title"[^>]*>[^<]+<em>[^<]+<\/em>/);
                assert.match(html, /class="thread__line"[^>]*preserveAspectRatio="none"/);
                assert.equal((html.match(/data-thread-route\b/g) || []).length, 1);
                assert.equal((html.match(/data-thread-trail\b/g) || []).length, 3);
                assert.match(html, /class="thread"[^>]*>\s*<div class="thread__band">/);
                assert.doesNotMatch(html, /class="thread__track"/);
                assert.doesNotMatch(html, /data-thread-trail[^>]*pathLength=/);
                assert.equal((html.match(/data-thread-dot\b/g) || []).length, 1);
                assert.match(html, /data-thread-trace opacity="0"/);
                assert.doesNotMatch(html, /thread__line-edge/);
                assert.ok(output.includes('redesign/thread-concept.webp'));
                assert.match(html, /class="thread__footer-rule"/);
                assert.match(html, /class="thread__message">[^<]+<\/p>/);
                assert.equal((html.match(/class="thread__message"/g) || []).length, 1);
                assert.match(html, /class="thread__footer" aria-hidden="true">\s*<span class="thread__footer-rule"/);
                assert.match(html, /redesign\/cover\.css/);
                assert.match(html, /redesign\/cover-concept\.webp/);
                for (const id of ['build', 'organize', 'connect', 'geneograph'])
                    assert.match(html, new RegExp('id="' + id + '" class="concept-exhibition__stage"'));
                assert.equal((html.match(/data-view-capture/g) || []).length, 20);
                assert.equal((html.match(/class="concept-board__full-image"[^>]*data-view-capture/g) || []).length, 4);
                assert.equal((html.match(/class="spread-caption"><span class="capture-touch-hint">[^<]+<\/span>[^<]+<\/figcaption>/g) || []).length, 4);
                assert.doesNotMatch(html, /class="exhibition-note"/);
                assert.match(html, /<dialog class="capture-dialog"/);
                assert.match(html, /class="concept-board__back" src="(?:\.\.\/)*redesign\/installation-base\.webp"/);
                assert.match(html, /class="concept-board__foreground" src="(?:\.\.\/)*redesign\/installation-foreground\.webp"/);
                assert.match(html, /data-board-connections/);
                assert.doesNotMatch(html, /data-board-thread|concept-board__anchor/);
                for (const name of ['installation-base.webp', 'installation-foreground.webp', 'anna-portrait-card.webp', 'marriage-record-1908.webp', 'emil-portrait-card.webp', 'riverside-town-photo.webp', 'research-note-card.webp'])
                    assert.ok(output.includes('redesign/' + name));
                assert.equal((html.match(/data-board-card="[^"]+" aria-pressed="false" disabled/g) || []).length, 5);
                assert.equal((html.match(/data-board-panel="/g) || []).length, 5);
                assert.match(html, /class="concept-board__note-content"/);
                assert.match(html, /class="concept-board__note-text"/);
                assert.doesNotMatch(html, /concept-board__fallback|concept-discover__foot|concept-discover__demo/);
                const practice = html.match(/<section class="concept-practice"[^>]*>[\s\S]*?<\/section>/)?.[0];
                assert.ok(practice);
                assert.match(practice, /id="practice"/);
                assert.match(practice, /class="concept-practice__figure"/);
                assert.match(practice, /<img[^>]*src="(?:\.\.\/)*\/?redesign\/geneograph-prism-of-history\.webp"[^>]*alt="[^"]+"/);
                assert.match(practice, /id="concept-practice-title"[^>]*>[^<]+<em>[^<]+<\/em>/);
                assert.doesNotMatch(practice, /<figcaption|<a\b|<button\b/);
                const invitation = html.match(/<section class="concept-invitation"[^>]*>[\s\S]*?<\/section>/)?.[0];
                assert.ok(invitation);
                assert.match(invitation, /class="concept-invitation__art"/);
                assert.match(invitation, /class="concept-invitation__heading"/);
                assert.match(invitation, /class="concept-invitation__paths"/);
                assert.match(invitation, /class="concept-invitation__expectations"/);
                assert.match(invitation, /class="invite-primary" href="https:\/\/geneograph-team\.github\.io\/geneograph-prototype\/\?lang=/);
                assert.match(invitation, /<section class="concept-invitation" id="research-group"[^>]*tabindex="-1"/);
                assert.match(invitation, /class="concept-invitation__inner" id="demo"/);
                assert.match(invitation, /class="concept-invitation__group"/);
                assert.match(html, /<section class="concept-product" id="workspace"[^>]*tabindex="-1"/);
                assert.match(html, /<section class="concept-discover" id="discover"[^>]*tabindex="-1"/);
                assert.equal((invitation.match(/<form\b/g) || []).length, 1);
                assert.match(invitation, /id="research-email"[^>]*aria-describedby="research-privacy"/);
                assert.match(invitation, /id="research-privacy"/);
                assert.doesNotMatch(invitation, /Design preview|closing-preview-note|invite-preview|<p role="status">/);
                if (mode === 'local-test')
                {
                    assert.match(invitation, /action="#" method="GET"/);
                    assert.match(invitation, /type="submit" disabled/);
                }
                assert.match(html, /class="exhibit-number">01</);
                assert.match(html, /class="exhibit-number">04</);
            }
        }
        else assert.doesNotMatch(html, /redesign\/appearance\.js|redesign\/header\.js|data-header-panel|data-appearance-control/);

        if (mode === 'local-test')
            assert.doesNotMatch(html, /api\.web3forms\.com\/submit|name="access_key"/);
        else
            for (const match of html.matchAll(/name="access_key" value="([^"]+)"/g)) productionKeys.add(match[1]);
        for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g))
        {
            const value = match[1].replaceAll('&amp;', '&');
            if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) continue;
            const relative = decodeURIComponent(value.split(/[?#]/)[0]);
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
    if (mode === 'production') assert.ok(productionKeys.size, 'Expected production form configuration');
    if (mode === 'local-test')
    {
        for (const file of output.filter(name => /\.(?:html|css|js)$/.test(name)))
        {
            const content = await readFile(path.join('bin', file), 'utf8');
            for (const key of productionKeys) assert.ok(!content.includes(key), 'Production form key found in local output');
        }
    }
    const handler = await readFile('bin/ResearchGroup.js', 'utf8');
    if (mode === 'local-test')
    {
        assert.doesNotMatch(handler, /fetch\s*\(/);
        assert.match(handler, /@example\.invalid/);
        assert.match(await readFile('bin/_headers', 'utf8'), /noindex/);
    }
    else
    {
        assert.match(handler, /fetch\s*\(/);
        assert.match(await readFile('bin/contact/index.html', 'utf8'), /api\.web3forms\.com\/submit/);
        assert.ok(!output.includes('_headers'));
    }
}
console.log('Localized routes, metadata, assets, license and form isolation passed');
