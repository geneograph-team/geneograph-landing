import { defaultLanguage } from './languages.js';
import i18next from 'i18next';

function flatten(value, prefix = '', result = Object.create(null))
{
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid catalog');
    for (const [key, entry] of Object.entries(value))
    {
        const name = prefix ? `${prefix}.${key}` : key;
        if (typeof entry === 'string') result[name] = entry;
        else if (entry && typeof entry === 'object' && !Array.isArray(entry)) flatten(entry, name, result);
        else throw new Error(`Invalid translation value: ${name}`);
    }
    return result;
}

const pluralPattern = /_(zero|one|two|few|many|other)$/;
function placeholders(text)
{
    return [...new Set([...text.matchAll(/{{-?\s*([^},\s]+)[^}]*}}/g)].map((match) => match[1]))].sort();
}

export function validateCatalogs(catalogs)
{
    if (!catalogs || !Object.hasOwn(catalogs, defaultLanguage)) throw new Error('Default language catalog is required');
    const english = flatten(catalogs[defaultLanguage]);
    const pluralBases = new Set(Object.keys(english).filter((key) => key.endsWith('_other')).map((key) => key.slice(0, -6)));
    const normalKeys = Object.keys(english).filter((key) => {
        const match = key.match(pluralPattern);
        return !match || !pluralBases.has(key.slice(0, -match[0].length));
    });
    const errors = [];
    for (const [language, catalog] of Object.entries(catalogs))
    {
        const entries = flatten(catalog);
        const required = new Map(normalKeys.map((key) => [key, english[key]]));
        for (const base of pluralBases)
        {
            for (const category of new Intl.PluralRules(language).resolvedOptions().pluralCategories)
            {
                required.set(`${base}_${category}`, english[`${base}_${category}`] ?? english[`${base}_other`]);
            }
        }
        for (const [key, value] of Object.entries(entries))
        {
            if (!value.trim()) errors.push(`${language}: empty translation ${key}`);
            if (!required.has(key)) errors.push(`${language}: unexpected translation ${key}`);
        }
        for (const [key, value] of required)
        {
            if (!Object.hasOwn(entries, key)) errors.push(`${language}: missing translation ${key}`);
            else if (JSON.stringify(placeholders(value)) !== JSON.stringify(placeholders(entries[key])))
                errors.push(`${language}: interpolation mismatch ${key}`);
        }
    }
    if (errors.length) throw new Error(errors.join('\n'));
}

export async function createTranslators(catalogs)
{
    validateCatalogs(catalogs);
    const instance = i18next.createInstance();
    const resources = Object.fromEntries(Object.entries(catalogs).map(([locale, translation]) => [locale, { translation }]));
    await instance.init({
        resources,
        supportedLngs: Object.keys(catalogs),
        fallbackLng: false,
        load: 'currentOnly',
        returnEmptyString: false,
        initAsync: false,
        interpolation: { escapeValue: false }
    });
    return Object.fromEntries(Object.keys(catalogs).map((locale) =>
    {
        const translate = instance.getFixedT(locale);
        return [locale, (key, options = {}) =>
        {
            if (typeof key !== 'string' || !instance.exists(key, { ...options, lng: locale, fallbackLng: false }))
                throw new Error(`Missing translation ${locale}: ${key}`);
            return translate(key, options);
        }];
    }));
}
