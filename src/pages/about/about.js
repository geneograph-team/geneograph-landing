(function ()
{
    const hero = document.querySelector('[data-about-hero]');
    if (!hero || typeof window.matchMedia !== 'function') return;
    const shards = Array.from(hero.querySelectorAll('[data-shard]')).map(node =>
        ({
            node,
            values: node.dataset.shard.split(' ').map(Number),
            wide: node.dataset.shardWide.split(' ').map(Number)
        }));
    const stage = hero.querySelector('[data-shard-stage]');
    const inner = hero.querySelector('.about-hero__inner');
    const art = hero.querySelector('.about-hero__art');
    const svg = art.querySelector('svg');
    const copy = hero.querySelector('.about-hero__copy');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wide = window.matchMedia('(min-width: 1121px) and (min-height: 700px)');
    const duration = 1800;
    let pending = false;
    let started = null;
    // A page opened further down, or returned to, has nothing left to play.
    let t = window.scrollY > 0 ? 1 : 0;
    function update()
    {
        if (reduced.matches)
        {
            hero.dataset.aboutScattered = 'false';
            stage.removeAttribute('transform');
            for (const { node } of shards) node.removeAttribute('transform');
            return;
        }
        // Quick to answer the first scroll, slow to settle.
        const remaining = (1 - t) ** 3 * (1 + 3 * t);
        // All pieces sample the same master. The assembled state uses the
        // uncut master to avoid antialiasing gaps along the clip boundaries.
        // On wide desktops use a field around the entire editorial block,
        // anchored to the inner layout instead of the left SVG viewport.
        // Convert screen-relative targets to the shared master coordinates.
        let field = null;
        if (wide.matches && t < 1)
        {
            const panel = inner.getBoundingClientRect();
            const viewport = hero.getBoundingClientRect();
            const artBox = svg.getBoundingClientRect();
            const gutter = Math.min(180, Math.max(0, (viewport.width - panel.width) / 2));
            const scale = artBox.width / 1480;
            if (scale > 0)
            {
                field = {
                    x: panel.left - gutter + 24,
                    y: panel.top,
                    width: panel.width + gutter * 2 - 48,
                    height: panel.height,
                    artBox,
                    copyBox: copy.getBoundingClientRect(),
                    scale
                };
            }
        }
        hero.dataset.aboutScattered = String(t < 1);
        stage.setAttribute('transform', 'translate(500 240) scale(' + (1.24 - .24 * remaining) + ') translate(-500 -240)');
        for (const { node, values: [x, y, angle, cx, cy], wide: [fx, fy] } of shards)
        {
            if (t === 1)
            {
                node.removeAttribute('transform');
                continue;
            }
            let dx = x, dy = y;
            if (field)
            {
                let px = field.x + field.width * fx;
                let py = field.y + field.height * fy;
                const text = field.copyBox;
                // Keep the large right-hand fragments visible, not parked
                // behind opaque text. The text-block shields handle crossings.
                if (px > text.left - 45 && px < text.right + 45 &&
                    py > text.top - 38 && py < text.bottom + 38)
                {
                    const choices = [
                        [px, text.top - 55],
                        [px, text.bottom + 55],
                        [text.right + 65, py],
                        [text.left - 65, py]
                    ].filter(([tx, ty]) =>
                        tx >= field.x && tx <= field.x + field.width &&
                        ty >= field.y && ty <= field.y + field.height);
                    if (choices.length)
                    {
                        choices.sort((a, b) => Math.hypot(a[0] - px, a[1] - py) - Math.hypot(b[0] - px, b[1] - py));
                        [px, py] = choices[0];
                    }
                }
                dx = (px - field.artBox.left) / field.scale - 240 - cx;
                dy = (py - field.artBox.top) / field.scale - 240 - cy;
            }
            node.setAttribute('transform', 'translate(' + (dx * remaining) + ' ' + (dy * remaining) + ') rotate(' + (angle * remaining) + ' ' + cx + ' ' + cy + ')');
        }
    }
    function play(now)
    {
        started ??= now;
        t = reduced.matches ? 1 : Math.min(1, (now - started) / duration);
        update();
        if (t < 1) window.requestAnimationFrame(play);
    }
    // The first scroll starts the assembly, which then plays by itself. The
    // page keeps scrolling normally. On short screens it waits for the artwork.
    function start()
    {
        const box = art.getBoundingClientRect();
        if (t === 0 && box.top + box.height / 2 > window.innerHeight) return;
        window.removeEventListener('scroll', start);
        if (t === 0) window.requestAnimationFrame(play);
    }
    function schedule()
    {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(() => { pending = false; update(); });
    }
    for (const query of [reduced, wide])
    {
        if (query.addEventListener) query.addEventListener('change', update);
        else if (query.addListener) query.addListener(update);
    }
    window.addEventListener('scroll', start, { passive: true });
    window.addEventListener('resize', schedule);
    document.fonts?.ready.then(schedule);
    update();
})();
