const languageCopy = __GENEO_LANGUAGE_MESSAGES__;

(function ()
{
    const supported = ['en', 'ru'];
    const current = document.documentElement.lang;
    const storageKey = 'geneograph-landing-language';
    const dismissedKey = 'geneograph-landing-language-dismissed';
    const links = [...document.querySelectorAll('.language-options a[lang]')];
    function read(key)
    {
        try { return localStorage.getItem(key); } catch { return null; }
    }
    function write(key, value)
    {
        try { localStorage.setItem(key, value); } catch { /* Optional preference storage. */ }
    }
    for (const link of links)
    {
        link.addEventListener('click', () =>
        {
            if (supported.includes(link.lang)) write(storageKey, link.lang);
            if (location.hash) link.hash = location.hash;
        });
    }
    if (read(storageKey) || read(dismissedKey)) return;
    const preferred = (navigator.languages || [navigator.language]).map(value => value.toLowerCase().split('-')[0]).find(value => supported.includes(value));
    if (!preferred || preferred === current) return;
    const target = links.find(link => link.lang === preferred);
    if (!target) return;
    const notice = document.createElement('aside');
    notice.className = 'language-suggestion';
    notice.setAttribute('aria-label', languageCopy[preferred].label);
    const label = document.createElement('span');
    label.textContent = languageCopy[preferred].suggestion;
    const link = document.createElement('a');
    link.href = target.href;
    if (location.hash) link.hash = location.hash;
    link.textContent = languageCopy[preferred].action;
    link.addEventListener('click', () => write(storageKey, preferred));
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.textContent = languageCopy[preferred].dismiss;
    dismiss.addEventListener('click', () => { write(dismissedKey, '1'); notice.remove(); });
    notice.append(label, link, dismiss);
    document.querySelector('.site-header')?.after(notice);
})();
