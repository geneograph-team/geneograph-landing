(function ()
{
    const header = document.querySelector('[data-header]');
    if (!header) return;
    const root = document.documentElement;
    const toggle = header.querySelector('[data-menu-toggle]');
    const panel = header.querySelector('[data-header-panel]');
    const details = Array.from(header.querySelectorAll('details'));
    const cover = document.querySelector('.hero');
    const homepage = document.querySelector('.product');
    const footer = homepage && document.querySelector('.editorial-footer');
    // Homepage chapters follow their actual background fields, including
    // the neutral reading-rule band immediately after the Thread artwork.
    const homeTones = homepage ? [
        [document.querySelector('.thread__footer'), 'neutral'],
        [homepage, 'neutral'],
        [document.querySelector('.perspective'), 'burgundy'],
        [document.querySelector('.discover'), 'blue'],
        [document.querySelector('.invitation'), 'cover']
    ] : [];
    const initiallyCover = header.classList.contains('editorial-header--cover');
    const aboutVision = header.classList.contains('editorial-header--about') ? document.querySelector('.about-vision') : null;
    const mobile = matchMedia('(max-width: 1120px)');
    let scrollAnchor = Math.max(0, window.scrollY);
    let scrollFrame = null;
    let locked = [];
    let navigation = null;
    let attentionObserver = null;
    function closeMenu(restore)
    {
        if (header.dataset.open !== 'true') return;
        closeDetails();
        header.dataset.open = 'false';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.querySelector('[data-menu-label]').textContent = header.querySelector('[data-open-label]').textContent;
        document.body.classList.remove('header-menu-open');
        for (const [element, inert] of locked) element.inert = inert;
        locked = [];
        if (restore) toggle.focus();
    }
    function closeDetails(except)
    {
        for (const item of details) if (item !== except) item.open = false;
    }
    toggle.addEventListener('click', () =>
    {
        if (header.dataset.open === 'true') { closeMenu(true); return; }
        header.dataset.open = 'true';
        header.dataset.hidden = 'false';
        toggle.setAttribute('aria-expanded', 'true');
        toggle.querySelector('[data-menu-label]').textContent = header.querySelector('[data-close-label]').textContent;
        document.body.classList.add('header-menu-open');
        locked = Array.from(document.body.children).filter(element => element !== header && !element.contains(header)).map(element => [element, element.inert]);
        for (const [element] of locked) element.inert = true;
        panel.querySelector('summary, a, button')?.focus();
    });
    for (const item of details) item.addEventListener('toggle', () => { if (item.open) closeDetails(item); });
    document.addEventListener('click', event =>
    {
        for (const item of details) if (item.open && !item.contains(event.target)) item.open = false;
        if (!homepage || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest?.('a[href]');
        if (!link || link.closest('[data-exhibit]') || link.hasAttribute('download') ||
            (link.target && link.target.toLowerCase() !== '_self')) return;
        const url = new URL(link.href, location.href);
        if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
        const target = homeDestination(url.hash);
        if (!target) return;
        event.preventDefault();
        if (location.hash !== url.hash) history.pushState(null, '', url.hash);
        navigateHome(target, url.hash);
    });
    document.addEventListener('focusin', event => { if (!header.contains(event.target)) closeDetails(); });
    header.addEventListener('click', event =>
    {
        if (event.target.closest('a')) { closeMenu(false); closeDetails(); }
    });
    document.addEventListener('keydown', event =>
    {
        if (event.key === 'Escape')
        {
            const open = details.find(item => item.open);
            if (open) { open.open = false; open.querySelector('summary').focus(); }
            else closeMenu(true);
        }
        if (event.key === 'Tab' && header.dataset.open === 'true' && mobile.matches)
        {
            const items = Array.from(header.querySelectorAll('a[href], button, summary, select')).filter(item => !item.disabled && item.getClientRects().length);
            const first = items[0], last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
    });
    function setHidden(hidden)
    {
        const value = String(hidden);
        if (header.dataset.hidden !== value) header.dataset.hidden = value;
    }
    function homeDestination(hash)
    {
        if (!homepage) return null;
        if (['#workspace', '#build', '#organize', '#connect', '#geneograph'].includes(hash)) return homepage;
        if (hash === '#discover') return document.getElementById('discover');
        // #research-group is the section's former address, still linked elsewhere.
        if (['#early-access', '#research-group', '#demo'].includes(hash)) return document.getElementById('early-access');
        return null;
    }
    function clearAttention()
    {
        attentionObserver?.disconnect();
        attentionObserver = null;
        document.querySelector('.invitation .research-submit')?.removeAttribute('data-attention');
    }
    function highlightSignup()
    {
        const button = document.querySelector('.invitation .research-submit');
        if (!button) return;
        function highlight()
        {
            attentionObserver?.disconnect();
            attentionObserver = null;
            button.setAttribute('data-attention', '');
        }
        // On narrow layouts the form may be below the section heading.
        // Begin the one-time emphasis only when the button is in view.
        if (typeof IntersectionObserver === 'function')
        {
            attentionObserver = new IntersectionObserver(entries =>
            {
                if (entries.some(entry => entry.isIntersecting)) highlight();
            }, { threshold: .5 });
            attentionObserver.observe(button);
        }
        else highlight();
    }
    function finishNavigation()
    {
        if (!navigation) return;
        const signup = navigation.signup;
        navigation = null;
        scrollAnchor = Math.max(0, window.scrollY);
        if (signup) highlightSignup();
    }
    function navigateHome(target, hash, instant = false, moveFocus = true)
    {
        closeMenu(false);
        closeDetails();
        clearAttention();
        // Requested navigation moves the reading position to the section;
        // the initial fragment correction only repositions the page.
        if (moveFocus) target.focus({ preventScroll: true });
        const top = Math.max(0, Math.min(
            window.scrollY + target.getBoundingClientRect().top,
            root.scrollHeight - window.innerHeight
        ));
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        navigation = { top, signup: hash === '#early-access' };
        setHidden(true);
        scrollAnchor = Math.max(0, window.scrollY);
        // Use the section's document position, not scrollIntoView's global
        // sticky-header padding. Keep the header hidden in either direction.
        window.scrollTo({ top, behavior: instant || reduced ? 'instant' : 'smooth' });
        if (Math.abs(window.scrollY - top) <= 1) finishNavigation();
    }
    function updateHomeTone()
    {
        let tone = 'cover';
        for (const [section, sectionTone] of homeTones)
        {
            if (section && section.getBoundingClientRect().top <= header.offsetHeight)
                tone = sectionTone;
        }
        if (header.dataset.homeTone !== tone) header.dataset.homeTone = tone;
        // Reuse the fixed editorial foreground, logo, CTA and focus colors
        // on all dark chapters; the neutral spread follows the active theme.
        header.classList.toggle('editorial-header--cover', tone !== 'neutral');
    }
    function updateScroll()
    {
        const y = Math.max(0, window.scrollY);
        if (homepage) updateHomeTone();
        else if (initiallyCover && cover) header.classList.toggle('editorial-header--cover', cover.getBoundingClientRect().bottom > header.offsetHeight);
        if (aboutVision) header.classList.toggle('editorial-header--cover', aboutVision.getBoundingClientRect().top <= header.offsetHeight);

        if (navigation)
        {
            setHidden(true);
            scrollAnchor = y;
            if (Math.abs(y - navigation.top) <= 1) finishNavigation();
            return;
        }

        // Sticky positioning cannot move above its natural position near the page top.
        if (y < header.offsetHeight || header.contains(document.activeElement) || header.dataset.open === 'true' || details.some(item => item.open))
        {
            setHidden(false);
            scrollAnchor = y;
            return;
        }

        // Measure from the last direction's extreme, not individual scroll events.
        // Small reversals should not restart the header transition.
        const hidden = header.dataset.hidden === 'true';
        scrollAnchor = hidden ? Math.max(scrollAnchor, y) : Math.min(scrollAnchor, y);
        if (Math.abs(y - scrollAnchor) >= 12)
        {
            setHidden(!hidden);
            scrollAnchor = y;
        }
    }
    window.addEventListener('scroll', () =>
    {
        if (scrollFrame !== null) return;
        scrollFrame = window.requestAnimationFrame(() =>
        {
            scrollFrame = null;
            updateScroll();
        });
    }, { passive: true });
    if (homepage)
    {
        // Recheck the section after fonts/images and restored scroll settle.
        window.addEventListener('load', updateHomeTone, { once: true });
        // Explicit user input restores the ordinary direction-sensitive header.
        function interruptNavigation()
        {
            if (!navigation) return;
            navigation = null;
            scrollAnchor = Math.max(0, window.scrollY);
        }
        window.addEventListener('wheel', interruptNavigation, { passive: true });
        window.addEventListener('touchstart', interruptNavigation, { passive: true });
        window.addEventListener('keydown', interruptNavigation);
        document.addEventListener('scrollend', finishNavigation);
        window.addEventListener('hashchange', () =>
        {
            const target = homeDestination(location.hash);
            if (target) navigateHome(target, location.hash, true);
            else { interruptNavigation(); clearAttention(); }
        });
        // The exhibition selects the initial outcome in home.js. Correct
        // the browser's initial fragment placement after resources load.
        const initialHash = location.hash;
        if (homeDestination(initialHash))
            window.addEventListener('load', () =>
            {
                if (location.hash !== initialHash) return;
                window.requestAnimationFrame(() =>
                {
                    if (location.hash === initialHash) navigateHome(homeDestination(initialHash), initialHash, true, false);
                });
            }, { once: true });
    }
    header.addEventListener('focusin', () =>
    {
        navigation = null;
        setHidden(false);
        scrollAnchor = Math.max(0, window.scrollY);
    });
    function onResize()
    {
        const focus = document.activeElement;
        closeMenu(false);
        closeDetails();
        if (focus && header.contains(focus) && !focus.getClientRects().length)
            header.querySelector('.editorial-brand').focus();
        measureHeader();
        updateScroll();
    }
    if (mobile.addEventListener) mobile.addEventListener('change', onResize);
    else mobile.addListener(onResize);
    function measureHeader()
    {
        root.style.setProperty('--header-height', header.getBoundingClientRect().height + 'px');
        // If the invitation and footer are shorter than the viewport, make
        // just enough room for the invitation's start to reach the top.
        if (footer) root.style.setProperty('--homepage-footer-height', footer.getBoundingClientRect().height + 'px');
    }
    if (typeof ResizeObserver === 'function')
    {
        const observer = new ResizeObserver(measureHeader);
        observer.observe(header);
        if (footer) observer.observe(footer);
    }
    window.addEventListener('resize', () => { measureHeader(); updateScroll(); });
    root.dataset.headerReady = 'true';
    measureHeader();
    updateScroll();
})();

// Footer language and appearance menus close like the header's.
(function ()
{
    const details = Array.from(document.querySelectorAll('.editorial-footer details'));
    if (!details.length) return;
    function close(item, restore)
    {
        item.open = false;
        if (restore) item.querySelector('summary').focus();
    }
    for (const item of details)
    {
        item.addEventListener('toggle', () =>
        {
            if (item.open) for (const other of details) if (other !== item) other.open = false;
        });
        item.addEventListener('click', event =>
        {
            if (event.target.closest('[data-appearance-option]')) close(item, true);
        });
    }
    document.addEventListener('click', event =>
    {
        for (const item of details) if (item.open && !item.contains(event.target)) close(item, false);
    });
    document.addEventListener('focusin', event =>
    {
        for (const item of details) if (item.open && !item.contains(event.target)) close(item, false);
    });
    document.addEventListener('keydown', event =>
    {
        const open = details.find(item => item.open);
        if (event.key === 'Escape' && open) close(open, true);
    });
})();
