import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { languages, defaultLanguage, validateLanguages } from '../../build/languages.js';
import { createTranslators, renderLinks, validateCatalogs } from '../../build/localization.js';

validateLanguages(languages);
assert.throws(() => validateLanguages([...languages, languages[0]]), /Duplicate locale ID/);
assert.throws(() => validateLanguages([languages[0], { ...languages[1], prefix: '../' }]), /Invalid or duplicate locale prefix/);
assert.throws(() => validateLanguages([languages[0], { ...languages[1], dir: 'auto' }]), /Invalid locale display metadata/);
assert.throws(() => validateLanguages([languages[0], { ...languages[1], longHeadlines: undefined }]), /Invalid locale display metadata/);
assert.throws(() => validateLanguages([languages[0], { ...languages[1], shortName: '' }]), /Invalid locale display metadata/);

const catalogs = { en: { greeting: 'Hello {{name}}' }, ru: { greeting: 'Привет, {{name}}' } };
const translators = await createTranslators(catalogs);
assert.equal(translators.en('greeting', { name: 'A' }), 'Hello A');
assert.equal(translators.ru('greeting', { name: 'B' }), 'Привет, B');
assert.equal(translators.en('greeting', { name: 'C' }), 'Hello C');
assert.throws(() => translators.en('absent.from.every.catalog'), /Missing translation/);
assert.throws(() => validateCatalogs({ en: catalogs.en, ru: {} }), /missing translation/);
assert.throws(() => validateCatalogs({ en: catalogs.en, ru: { greeting: '' } }), /empty translation/);
assert.throws(() => validateCatalogs({ en: catalogs.en, ru: { greeting: 'Hi {{other}}' } }), /interpolation mismatch/);
assert.throws(() => validateCatalogs({ en: catalogs.en, ru: { ...catalogs.ru, extra: 'extra' } }), /unexpected translation/);
const plurals = {
    en: { item_one: '{{count}} item', item_other: '{{count}} items' },
    ru: { item_one: '{{count}} предмет', item_few: '{{count}} предмета', item_many: '{{count}} предметов', item_other: '{{count}} предмета' }
};
// Whole sentences carry named link markers; text is escaped and every marker needs one href.
assert.equal(renderLinks('Read our <privacy>privacy & terms</privacy>.', { privacy: '/legal/?a=1&b=2' }, 'k'),
    'Read our <a href="/legal/?a=1&amp;b=2">privacy &amp; terms</a>.');
assert.throws(() => renderLinks('Stray <b>bold', {}, 'k'), /Malformed link markup/);
assert.throws(() => renderLinks('See <docs>docs</docs>', {}, 'k'), /Missing link "docs"/);
assert.throws(() => renderLinks('Plain text', { docs: '/' }, 'k'), /Unused link "docs"/);
assert.throws(() => validateCatalogs({ en: { note: 'See <docs>docs</docs>.' }, ru: { note: 'См. документацию.' } }), /link markup mismatch/);
const pluralTranslators = await createTranslators(plurals);
assert.equal(pluralTranslators.ru('item', { count: 2 }), '2 предмета');
assert.throws(() => validateCatalogs({ en: plurals.en, ru: { ...plurals.ru, item_few: '' } }), /empty translation/);
const incomplete = { ...plurals.ru };
delete incomplete.item_many;
assert.throws(() => validateCatalogs({ en: plurals.en, ru: incomplete }), /missing translation/);
const landingCatalogs = Object.fromEntries(await Promise.all(languages.map(async ({ id: locale }) =>
    [locale, JSON.parse(await readFile(`locales/${locale}.json`, 'utf8'))])));
function checkSemanticKeys(value, prefix = '')
{
    for (const [key, entry] of Object.entries(value))
    {
        const name = prefix ? `${prefix}.${key}` : key;
        assert.doesNotMatch(key, /(?:_[0-9a-f]{6}|(?:^|_)(?:text|href|src)\d+)$/i, `Generated key: ${name}`);
        if (typeof entry !== 'string') checkSemanticKeys(entry, name);
    }
}
for (const catalog of Object.values(landingCatalogs))
{
    checkSemanticKeys(catalog);
    assert.ok(catalog.legal.rights.description);
    assert.ok(catalog.contact.intro.title);
}
validateCatalogs(landingCatalogs);

// Fink edits the catalogs through project.inlang; keep it aligned with the registry
// and keep the catalogs within what the inlang i18next plugin can round-trip.
const inlang = JSON.parse(await readFile('project.inlang/settings.json', 'utf8'));
assert.equal(inlang.baseLocale, defaultLanguage, 'Fink baseLocale must be the default language');
assert.deepEqual(inlang.locales, languages.map(language => language.id), 'Fink locales must list the registered languages in order');
assert.equal(inlang['plugin.inlang.i18next']?.pathPattern, './locales/{locale}.json');
for (const [locale, catalog] of Object.entries(landingCatalogs))
{
    (function checkFinkFormat(value, prefix)
    {
        for (const [key, entry] of Object.entries(value))
        {
            const name = prefix + key;
            assert.doesNotMatch(key, /_zero$/, locale + ': Fink does not support _zero plurals: ' + name);
            if (typeof entry !== 'string') checkFinkFormat(entry, name + '.');
            else
            {
                assert.doesNotMatch(entry, /{{[^}]*,[^}]*}}/, locale + ': placeholder format options: ' + name);
                assert.doesNotMatch(entry, /\$t\(/, locale + ': $t() nesting: ' + name);
            }
        }
    })(catalog, '');
}
console.log('Translation isolation, plural rules and catalog validation passed');
