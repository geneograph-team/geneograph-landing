import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createTranslators, validateCatalogs } from '../../build/localization.js';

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
const pluralTranslators = await createTranslators(plurals);
assert.equal(pluralTranslators.ru('item', { count: 2 }), '2 предмета');
assert.throws(() => validateCatalogs({ en: plurals.en, ru: { ...plurals.ru, item_few: '' } }), /empty translation/);
const incomplete = { ...plurals.ru };
delete incomplete.item_many;
assert.throws(() => validateCatalogs({ en: plurals.en, ru: incomplete }), /missing translation/);
const landingCatalogs = Object.fromEntries(await Promise.all(['en', 'ru'].map(async locale =>
    [locale, JSON.parse(await readFile(`build/locales/${locale}.json`, 'utf8'))])));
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
    assert.ok(catalog.legal.rights.accessAndCorrection);
    assert.ok(catalog.home.organize.archive.description);
}
validateCatalogs(landingCatalogs);
console.log('Translation isolation, plural rules and catalog validation passed');
