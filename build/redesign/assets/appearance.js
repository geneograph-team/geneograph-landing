(function ()
{
    const root = document.documentElement;
    const appearanceKey = 'geneograph-landing-appearance';
    const darkQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
    const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    function read(key)
    {
        try { return localStorage.getItem(key); } catch { return null; }
    }
    function write(key, value)
    {
        try { localStorage.setItem(key, value); } catch { /* Optional preference storage. */ }
    }
    let appearance = ['light', 'dark', 'system'].includes(read(appearanceKey)) ? read(appearanceKey) : 'system';
    function apply()
    {
        const dark = appearance === 'dark' || (appearance === 'system' && darkQuery?.matches);
        root.dataset.appearance = appearance;
        root.dataset.theme = dark ? 'dark' : 'light';
        root.dataset.motion = motionQuery?.matches ? 'reduce' : 'system';
        for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
            meta.content = dark ? '#0D1112' : '#F2F3F4';
        for (const select of document.querySelectorAll('[data-appearance-control]')) select.value = appearance;
    }
    function listen(query)
    {
        if (!query) return;
        if (query.addEventListener) query.addEventListener('change', apply);
        else if (query.addListener) query.addListener(apply);
    }
    listen(darkQuery);
    listen(motionQuery);
    apply();
    document.addEventListener('DOMContentLoaded', () =>
    {
        for (const select of document.querySelectorAll('[data-appearance-control]'))
            select.addEventListener('change', () => { appearance = select.value; write(appearanceKey, appearance); apply(); });
        apply();
    });
})();
