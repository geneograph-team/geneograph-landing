import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import nunjucks from 'nunjucks';
import { languages } from '../../build/languages.js';
import { createTranslators, renderLinks } from '../../build/localization.js';

const catalogs = Object.fromEntries(await Promise.all(languages.map(async ({ id: locale }) =>
    [locale, JSON.parse(await readFile('build/locales/' + locale + '.json', 'utf8'))])));
function expand(value)
{
    if (typeof value === 'string') return value + ' [expanded]';
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expand(item)]));
}
const translators = await createTranslators({ ...catalogs, ar: expand(catalogs.en) });
const environment = new nunjucks.Environment(new nunjucks.FileSystemLoader('build/pages/_includes'), { autoescape: true });
environment.addFilter('tr', (key, locale) => translators[locale](key));
environment.addFilter('trLinks', (key, locale, hrefs) => renderLinks(translators[locale](key), hrefs, key));
environment.addFilter('link', () => 'index.html');
assert.equal(environment.renderString('{{ value }}', { value: '<script>alert(1)</script>' }), '&lt;script&gt;alert(1)&lt;/script&gt;');
const template = (await readFile('build/pages/contact.njk', 'utf8')).replace(/^---[\s\S]*?---\s*/, '');
const pseudo = environment.renderString(template, { locale: { id: 'ar', prefix: 'qa/', dir: 'rtl' } });
assert.match(pseudo, /\[expanded\]/);
assert.match(pseudo, /<main\b/);
assert.ok(!(await readFile('bin/sitemap.xml','utf8')).includes('/qa/'));

const source = (await readFile('src/Language.js','utf8')).replace('__GENEO_LANGUAGES__', JSON.stringify({ en: 'ltr', ru: 'ltr', 'zh-Hant': 'ltr' })).replace('__GENEO_LANGUAGE_MESSAGES__', JSON.stringify({
    en: { label:'English', suggestion:'English?', action:'English', dismiss:'Close' },
    ru: { label:'Русский', suggestion:'Русский?', action:'Русский', dismiss:'Закрыть' },
    'zh-Hant': { label:'繁體中文', suggestion:'繁體中文？', action:'繁體中文', dismiss:'關閉' }
}));
function run(initial = {}, requested = ['ru-RU'], sectionTop = 100)
{
    const storage = new Map(Object.entries(initial));
    const links = ['en','ru','zh-Hant'].map(lang => ({ lang, href: 'https://test/' + lang, handlers: {}, addEventListener(name, fn) { this.handlers[name] = fn; } }));
    let inserted;
    const elements = [];
    function element(tag)
    {
        const node = { tag, children: [], handlers: {}, setAttribute() {}, append(...items) { this.children.push(...items); }, addEventListener(name, fn) { this.handlers[name] = fn; }, remove() { this.removed = true; } };
        elements.push(node); return node;
    }
    const section = { getBoundingClientRect: () => ({ top: sectionTop, bottom: sectionTop + 400, height: 400 }) };
    const document = { documentElement: { lang:'en' }, querySelectorAll: () => links, createElement: element, querySelector: () => ({ after(node) { inserted = node; } }), getElementById: id => id === 'privacy' ? section : null };
    const sessionStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
    const location = { hash:'#privacy' };
    vm.runInNewContext(source, { document, sessionStorage, location, navigator:{ languages:requested }, window:{ innerHeight:800 } });
    return { links, inserted, storage, location };
}
const first = run();
assert.ok(first.inserted, 'Eligible initial visit shows a suggestion');
assert.equal(first.inserted.lang, 'ru');
assert.equal(first.inserted.dir, 'ltr');
assert.equal(run({}, ['zh-Hant-TW-u-nu-hanidec']).inserted.lang, 'zh-Hant');
assert.equal(first.location.hash, '#privacy');
first.inserted.children[2].handlers.click();
assert.equal(first.storage.get('geneograph-landing-language-dismissed'), '1');
assert.equal(first.inserted.removed, true);
const chosen = run();
chosen.links[1].handlers.click();
assert.equal(chosen.storage.get('geneograph-landing-language'), 'ru');
assert.equal(chosen.links[1].hash, '#privacy', 'A fragment still on screen is kept');
const scrolledAway = run({}, ['ru-RU'], -2000);
scrolledAway.links[1].handlers.click();
assert.equal(scrolledAway.links[1].hash, '', 'A fragment scrolled out of view is dropped');
scrolledAway.inserted.children[1].handlers.click();
assert.equal(scrolledAway.inserted.children[1].hash, '');
assert.equal(run({ 'geneograph-landing-language':'en' }).inserted, undefined);
assert.equal(run({ 'geneograph-landing-language-dismissed':'1' }).inserted, undefined);
console.log('Language preference and unpublished pseudo-locale passed');
