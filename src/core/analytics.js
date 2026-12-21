// Cloudflare Web Analytics: cookieless visit and performance counts on the
// public landing host only. Nothing is stored in the browser. Section links
// (#build) are counted; pages with a query string or any other fragment, and
// visits whose referrer carries a query string or fragment, are not, so typed
// or shared parameters never reach the beacon.
(function ()
{
    const loader = document.querySelector('script[data-analytics]');
    if (!loader || location.origin !== 'https://geneograph.com') return;
    const token = loader.dataset.analytics;
    if (!/^[a-f0-9]{32}$/i.test(token)) return;

    const publicPath = /^\/(?:(?:ru|uk)\/)?(?:(?:about|contact|getting-started|help|legal)\/)?(?:index\.html)?$/;
    let referrer = null;
    try { referrer = document.referrer ? new URL(document.referrer) : null; } catch { return; }
    const safeReferrer = !referrer || (
        ['https:', 'http:'].includes(referrer.protocol) && !referrer.username && !referrer.password &&
        !referrer.search && !referrer.hash
    );
    const sectionLink = !location.hash || /^#[a-z][a-z0-9-]{0,40}$/.test(location.hash);
    if (!publicPath.test(location.pathname) || location.search || !sectionLink || !safeReferrer) return;

    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.setAttribute('data-cf-beacon', JSON.stringify({ token, spa: false }));
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    document.head.append(script);
})();
