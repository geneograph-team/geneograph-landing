// Shows the support card once per tab after two minutes of active use,
// counted across pages. Closing it hides it for 30 days; following either
// action, or joining early access, hides it for good. Nothing is sent anywhere.
(function ()
{
    const card = document.querySelector('[data-support-card]');
    const choiceKey = 'geneograph-landing-support';
    const activeKey = 'geneograph-landing-support-active';
    const shownKey = 'geneograph-landing-support-shown';
    const activeSeconds = 120;
    const idleAfter = 30000;
    const pause = 3000;
    const quietPeriod = 30 * 24 * 60 * 60 * 1000;
    let lastInput = Date.now();
    let timer = 0;

    // The footer and header links count as following the donation action,
    // including on pages without the card.
    document.addEventListener('click', event =>
    {
        if (event.target.closest?.('[data-support-action]')) finish('done');
    });
    if (!card) return;

    function hiddenByChoice()
    {
        const choice = localStorage.getItem(choiceKey);
        return choice === 'done' || Date.now() - Number(choice) < quietPeriod;
    }
    function finish(choice)
    {
        try { localStorage.setItem(choiceKey, choice); } catch { /* Optional preference storage. */ }
        clearInterval(timer);
        if (card) card.hidden = true;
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
        if (document.querySelector('#research-form[data-state="sent"]')) { finish('done'); return; }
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
            if (sessionStorage.getItem(shownKey) || hiddenByChoice()) return;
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
    const close = card.querySelector('[data-support-close]');
    close.addEventListener('click', () => finish(String(Date.now())));
    card.addEventListener('keydown', event => { if (event.key === 'Escape') finish(String(Date.now())); });
    timer = setInterval(tick, 1000);
})();
