// shortName: the code visitors see in the language menus; it can differ from the ID
// (UA for Ukrainian).
// longHeadlines: the language's headline words run long (as in Russian), so the
// cover and About headlines use their compact sizing to stay unbroken.
export const languages = [
    { id: 'en', name: 'English', shortName: 'EN', prefix: '', dir: 'ltr', demoLanguage: 'en', sampleProjectBadge: true, longHeadlines: false },
    { id: 'ru', name: 'Русский', shortName: 'RU', prefix: 'ru/', dir: 'ltr', demoLanguage: 'ru', sampleProjectBadge: false, longHeadlines: true },
    { id: 'uk', name: 'Українська', shortName: 'UA', prefix: 'uk/', dir: 'ltr', demoLanguage: 'uk', sampleProjectBadge: false, longHeadlines: true }
];
export const defaultLanguage = 'en';

export function validateLanguages(registry)
{
    const ids = new Set();
    const prefixes = new Set();
    for (const { id, name, shortName, prefix, dir, demoLanguage, longHeadlines } of registry)
    {
        if (!/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/.test(id) || Intl.getCanonicalLocales(id)[0] !== id)
            throw new Error('Invalid locale ID: ' + id);
        if (ids.has(id)) throw new Error('Duplicate locale ID: ' + id);
        ids.add(id);
        if (prefix !== (id === defaultLanguage ? '' : id.toLowerCase() + '/') || prefixes.has(prefix))
            throw new Error('Invalid or duplicate locale prefix: ' + prefix);
        if (typeof name !== 'string' || !name.trim() || typeof shortName !== 'string' || !shortName.trim() || !['ltr', 'rtl'].includes(dir) || typeof longHeadlines !== 'boolean')
            throw new Error('Invalid locale display metadata: ' + id);
        if (demoLanguage !== null && (typeof demoLanguage !== 'string' || !/^[a-z]{2,3}$/.test(demoLanguage)))
            throw new Error('Invalid prototype language mapping: ' + id);
        prefixes.add(prefix);
    }
    if (!ids.has(defaultLanguage) || !registry.find(locale => locale.id === defaultLanguage).demoLanguage)
        throw new Error('The default locale must map to a prototype language');
}
