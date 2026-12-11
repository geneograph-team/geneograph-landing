(function ()
{
    const control = document.querySelector('[data-analytics]');
    if (!control || location.origin !== 'https://geneograph.com') return;
    const token = control.dataset.analytics;
    if (!/^[a-f0-9]{32}$/i.test(token)) return;

    const publicPath = /^\/(?:ru\/)?(?:(?:about|contact|getting-started|help|legal)\/)?(?:index\.html)?$/;
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const safeReferrer = !referrer || (
        ['https:', 'http:'].includes(referrer.protocol) && !referrer.username && !referrer.password &&
        !referrer.search && !referrer.hash && (referrer.pathname === '/' ||
            referrer.origin === location.origin && publicPath.test(referrer.pathname))
    );
    const eligible = publicPath.test(location.pathname) && !location.search && !location.hash && safeReferrer;
    const allow = control.querySelector('[data-analytics-allow]');
    const withdraw = control.querySelector('[data-analytics-withdraw]');
    const key = 'geneograph-analytics-consent-v1';
    let active = false;

    function hasConsent()
    {
        try { return sessionStorage.getItem(key) === 'yes'; } catch { return false; }
    }

    function start()
    {
        if (!eligible || active || location.search || location.hash) return;
        const script = document.createElement('script');
        script.async = true;
        script.referrerPolicy = 'origin';
        script.setAttribute('data-cf-beacon', JSON.stringify({ token, spa: false }));
        script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
        active = true;
        document.head.append(script);
    }

    function stop()
    {
        if (!active) return;
        // Suppress final fetch, XHR and sendBeacon requests while the old
        // document unloads. The replacement document has its normal policy.
        const policy = document.createElement('meta');
        policy.httpEquiv = 'Content-Security-Policy';
        policy.content = "connect-src 'none'";
        document.head.append(policy);
        location.reload();
    }

    function showChoice(selected)
    {
        control.hidden = !eligible && !selected;
        allow.hidden = selected || !eligible;
        withdraw.hidden = !selected;
    }

    allow.addEventListener('click', () =>
    {
        if (!eligible || location.search || location.hash) return;
        try { sessionStorage.setItem(key, 'yes'); } catch { /* This page only. */ }
        start();
        showChoice(true);
        withdraw.focus();
    });
    withdraw.addEventListener('click', () =>
    {
        try { sessionStorage.removeItem(key); } catch { /* This page only. */ }
        showChoice(false);
        stop();
        if (!allow.hidden) allow.focus();
    });
    window.addEventListener('pageshow', event =>
    {
        if (!event.persisted) return;
        if (!hasConsent()) stop();
        showChoice(hasConsent());
    });

    showChoice(hasConsent());
    if (hasConsent()) start();
})();
