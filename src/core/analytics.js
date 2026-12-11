// Cloudflare Web Analytics: cookieless visit and performance counts on the
// public landing host only. Nothing is stored in the browser. Pages with a
// query string or fragment, and visits whose referrer carries one, are not
// measured, so typed or shared parameters never reach the beacon.
(function ()
{
    const loader = document.querySelector('script[data-analytics]');
    if (!loader || location.origin !== 'https://geneograph.com') return;
    const token = loader.dataset.analytics;
    if (!/^[a-f0-9]{32}$/i.test(token)) return;

    const publicPath = /^\/(?:ru\/)?(?:(?:about|contact|getting-started|help|legal)\/)?(?:index\.html)?$/;
    let referrer = null;
    try { referrer = document.referrer ? new URL(document.referrer) : null; } catch { return; }
    const safeReferrer = !referrer || (
        ['https:', 'http:'].includes(referrer.protocol) && !referrer.username && !referrer.password &&
        !referrer.search && !referrer.hash && (referrer.pathname === '/' ||
            referrer.origin === location.origin && publicPath.test(referrer.pathname))
    );
    if (!publicPath.test(location.pathname) || location.search || location.hash || !safeReferrer) return;

    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.setAttribute('data-cf-beacon', JSON.stringify({ token, spa: false }));
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    document.head.append(script);
})();
