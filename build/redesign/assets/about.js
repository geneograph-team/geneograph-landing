(function ()
{
    const hero = document.querySelector('[data-about-hero]');
    if (!hero || typeof window.matchMedia !== 'function') return;
    const shards = Array.from(hero.querySelectorAll('[data-shard]')).map(node =>
        ({ node, values: node.dataset.shard.split(' ').map(Number) }));
    const stage = hero.querySelector('[data-shard-stage]');
    const inner = hero.querySelector('.about-hero__inner');
    const art = hero.querySelector('.about-hero__art');
    const header = document.querySelector('[data-header]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 900px) and (min-height: 700px)');
    let pending = false;
    function update()
    {
        if (reduced.matches)
        {
            hero.dataset.aboutMotion = 'false';
            hero.dataset.aboutScattered = 'false';
            stage.removeAttribute('transform');
            for (const { node } of shards) node.removeAttribute('transform');
            return;
        }
        hero.dataset.aboutMotion = 'true';
        const top = desktop.matches ? hero.getBoundingClientRect().top : art.getBoundingClientRect().top;
        const headerHeight = header?.offsetHeight ?? 0;
        const travel = desktop.matches
            ? Math.max(120, hero.offsetHeight - inner.offsetHeight)
            : Math.max(100, Math.min(260, art.offsetHeight * .65));
        const start = desktop.matches ? headerHeight : Math.min(window.innerHeight * .8, headerHeight + art.offsetTop);
        const t = Math.max(0, Math.min(1, (start - top) / travel));
        const remaining = 1 - t * t * (3 - 2 * t);
        // All pieces sample the same master. The assembled state uses the
        // uncut master to avoid antialiasing gaps along the clip boundaries.
        hero.dataset.aboutScattered = String(t < 1);
        stage.setAttribute('transform', 'translate(500 240) scale(' + (1.24 - .24 * remaining) + ') translate(-500 -240)');
        for (const { node, values: [x, y, angle, cx, cy] } of shards)
        {
            if (t === 1) node.removeAttribute('transform');
            else node.setAttribute('transform', 'translate(' + (x * remaining) + ' ' + (y * remaining) + ') rotate(' + (angle * remaining) + ' ' + cx + ' ' + cy + ')');
        }
    }
    function schedule()
    {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(() => { pending = false; update(); });
    }
    for (const query of [reduced, desktop])
    {
        if (query.addEventListener) query.addEventListener('change', update);
        else if (query.addListener) query.addListener(update);
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.fonts?.ready.then(schedule);
    update();
})();
