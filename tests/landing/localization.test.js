import assert from 'node:assert/strict';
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
console.log('Translation isolation, plural rules and catalog validation passed');
