// Shows the support card after two minutes with the site on screen, counted
// across pages in the tab. Until it is closed it returns on the next page;
// closing it hides it for the rest of the tab session. Following one of its
// actions, or joining early access, hides it for good. Nothing is sent anywhere.
(function ()
{
    const card = document.querySelector('[data-support-card]');
    if (!card) return;
    const doneKey = 'geneograph-landing-support-done';
    const secondsKey = 'geneograph-landing-support-seconds';
    const closedKey = 'geneograph-landing-support-closed';
    const showAfter = 120;
    const pause = 3000;
    let lastInput = Date.now();
    let timer = 0;

    function finish()
    {
        try { localStorage.setItem(doneKey, '1'); } catch { /* Optional preference storage. */ }
        clearInterval(timer);
        card.hidden = true;
    }
    function close()
    {
        try { sessionStorage.setItem(closedKey, '1'); } catch { /* Optional preference storage. */ }
        clearInterval(timer);
        card.hidden = true;
    }
    function onScreen(element)
    {
        const box = element?.getBoundingClientRect();
        return Boolean(box) && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight;
    }
    function busy()
    {
        return Boolean(document.querySelector('[data-header][data-open="true"], [data-header] details[open], .editorial-footer details[open], dialog[open]')) ||
            Boolean(document.activeElement?.matches('input, textarea, select')) ||
            onScreen(document.querySelector('.invitation'));
    }
    function tick()
    {
        if (document.querySelector('#research-form[data-state="sent"]')) { finish(); return; }
        // The card gives way while the early access form is on screen.
        if (!card.hidden)
        {
            if (onScreen(document.querySelector('.invitation'))) card.hidden = true;
            return;
        }
        if (document.visibilityState !== 'visible') return;
        // Without working storage the card would return on every page, so it stays hidden.
        try
        {
            if (sessionStorage.getItem(closedKey) || localStorage.getItem(doneKey)) return;
            const seconds = (Number(sessionStorage.getItem(secondsKey)) || 0) + 1;
            sessionStorage.setItem(secondsKey, String(seconds));
            if (seconds < showAfter || Date.now() - lastInput < pause || busy()) return;
        }
        catch { clearInterval(timer); return; }
        card.hidden = false;
    }

    for (const name of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'scroll'])
        window.addEventListener(name, () => { lastInput = Date.now(); }, { passive: true });
    card.addEventListener('click', event =>
    {
        if (event.target.closest('[data-support-action]')) finish();
        else if (event.target.closest('[data-support-close]')) close();
    });
    card.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
    timer = setInterval(tick, 1000);
})();
