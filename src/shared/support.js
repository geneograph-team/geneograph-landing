// Shows the support card once per tab after two minutes of active use,
// counted across pages. Closing it hides it for the rest of the tab session;
// following one of its actions, or joining early access, hides it for good.
// Nothing is sent anywhere.
(function ()
{
    const card = document.querySelector('[data-support-card]');
    if (!card) return;
    const doneKey = 'geneograph-landing-support-done';
    const activeKey = 'geneograph-landing-support-active';
    const shownKey = 'geneograph-landing-support-shown';
    const activeSeconds = 120;
    const idleAfter = 30000;
    const pause = 3000;
    let lastInput = Date.now();
    let timer = 0;

    function finish()
    {
        try { localStorage.setItem(doneKey, '1'); } catch { /* Optional preference storage. */ }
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
            onScreen(document.querySelector('.language-suggestion')) ||
            onScreen(document.querySelector('.invitation'));
    }
    function tick()
    {
        if (document.querySelector('#research-form[data-state="sent"]')) { finish(); return; }
        // The card gives way once the visitor reaches the early access form.
        if (!card.hidden)
        {
            if (onScreen(document.querySelector('.invitation'))) card.hidden = true;
            return;
        }
        if (document.visibilityState !== 'visible') return;
        const quiet = Date.now() - lastInput;
        // Without working storage the card would return on every page, so it stays hidden.
        try
        {
            if (sessionStorage.getItem(shownKey) || localStorage.getItem(doneKey)) return;
            let active = Number(sessionStorage.getItem(activeKey)) || 0;
            if (quiet < idleAfter) sessionStorage.setItem(activeKey, String(active += 1));
            if (active < activeSeconds || quiet < pause || busy()) return;
            sessionStorage.setItem(shownKey, '1');
        }
        catch { clearInterval(timer); return; }
        card.hidden = false;
    }

    for (const name of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'scroll'])
        window.addEventListener(name, () => { lastInput = Date.now(); }, { passive: true });
    // Having been shown already keeps the card from returning in this tab.
    card.addEventListener('click', event =>
    {
        if (event.target.closest('[data-support-action]')) finish();
        else if (event.target.closest('[data-support-close]')) card.hidden = true;
    });
    card.addEventListener('keydown', event => { if (event.key === 'Escape') card.hidden = true; });
    timer = setInterval(tick, 1000);
})();
