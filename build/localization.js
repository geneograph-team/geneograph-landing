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
const linkPattern = /<([a-z][a-zA-Z0-9]*)>([^<>]*)<\/\1>/g;
function linkNames(text)
{
    return [...text.matchAll(linkPattern)].map((match) => match[1]).sort();
}
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Renders a translation whose links are named markers, such as
// "Read our <privacy>privacy notice</privacy>.", so translators keep whole
// sentences. Text is escaped; each marker needs exactly one href.
export function renderLinks(text, hrefs, key)
{
    let html = '';
    let last = 0;
    const used = new Set();
    for (const match of text.matchAll(linkPattern))
    {
        const href = hrefs?.[match[1]];
        if (typeof href !== 'string') throw new Error(`Missing link "${match[1]}" for ${key}`);
        if (used.has(match[1])) throw new Error(`Repeated link "${match[1]}" in ${key}`);
        used.add(match[1]);
        html += escapeHtml(text.slice(last, match.index)) + '<a href="' + escapeHtml(href) + '">' + escapeHtml(match[2]) + '</a>';
        last = match.index + match[0].length;
    }
    const rest = text.slice(last);
    if (/[<>]/.test(text.replace(linkPattern, ''))) throw new Error(`Malformed link markup in ${key}`);
    for (const name of Object.keys(hrefs ?? {}))
        if (!used.has(name)) throw new Error(`Unused link "${name}" for ${key}`);
    return html + escapeHtml(rest);
}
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
            else if (JSON.stringify(linkNames(value)) !== JSON.stringify(linkNames(entries[key])))
                errors.push(`${language}: link markup mismatch ${key}`);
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
