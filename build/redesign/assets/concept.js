(function ()
{
    document.documentElement.dataset.conceptReady = 'true';
    const cover = document.querySelector('.cover');
    const bridge = document.querySelector('.thread');
    const scene = bridge?.querySelector('.thread__scene');
    const band = bridge?.querySelector('.thread__band');
    if (cover && bridge && scene && band && typeof window.matchMedia === 'function')
    {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        const trace = scene.querySelector('[data-thread-trace]');
        const trails = Array.from(scene.querySelectorAll('[data-thread-trail]'));
        const dot = scene.querySelector('[data-thread-dot]');
        const path = scene.querySelector('[data-thread-route]');
        const pathLength = path?.getTotalLength() || 0;
        const trailSpans = [.14, .09, .04];
        let pending = false;
        function updateTrace(progress)
        {
            if (!trace || !dot || !pathLength) return;
            // Build the visible trail directly from the route geometry.
            // The stroke and dot share the exact same endpoint, regardless
            // of SVG scaling or non-scaling-stroke dash behavior.
            const opacity = Math.max(0, Math.min(1, progress / .035, (1 - progress) / .065));
            trace.setAttribute('opacity', String(opacity));
            if (opacity === 0) return;
            const distance = progress * pathLength;
            const point = path.getPointAtLength(distance);
            for (const [index, trail] of trails.entries())
            {
                const start = Math.max(0, distance - trailSpans[index] * pathLength);
                const first = path.getPointAtLength(start);
                let segment = 'M' + first.x + ' ' + first.y;
                for (let at = start + 2; at < distance; at += 2)
                {
                    const sample = path.getPointAtLength(at);
                    segment += ' L' + sample.x + ' ' + sample.y;
                }
                trail.setAttribute('d', segment + ' L' + point.x + ' ' + point.y);
            }
            dot.setAttribute('cx', String(point.x));
            dot.setAttribute('cy', String(point.y));
        }
        function updateMotion()
        {
            // Wait for the full band, or the full artwork if stacked content
            // is taller than the viewport. Use only its natural scroll range.
            const viewport = window.innerHeight;
            const rect = scene.getBoundingClientRect();
            const bandRect = band.getBoundingClientRect();
            const start = viewport - (bandRect.height <= viewport
                ? bandRect.height - (rect.top - bandRect.top) : rect.height);
            const travel = Math.max(1, Math.min(viewport * .78, 660, start));
            const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (start - rect.top) / travel));
            // Assemble the three crops before the light starts its journey.
            const assembly = Math.min(1, progress / .30);
            const traceProgress = Math.max(0, (progress - .30) / .70);
            bridge.style.setProperty('--thread-factor', String(1 - assembly));
            bridge.style.setProperty('--thread-connection', String(progress));
            updateTrace(reduced.matches ? 0 : Math.min(1, traceProgress));
            cover.style.setProperty('--cover-scroll', (reduced.matches ? 0 : Math.min(22, Math.max(0, window.scrollY) * .045)) + 'px');
        }
        function scheduleMotion()
        {
            if (pending) return;
            pending = true;
            window.requestAnimationFrame(() => { pending = false; updateMotion(); });
        }
        window.addEventListener('scroll', scheduleMotion, { passive: true });
        window.addEventListener('resize', scheduleMotion);
        if (reduced.addEventListener) reduced.addEventListener('change', updateMotion);
        else if (reduced.addListener) reduced.addListener(updateMotion);
        updateMotion();
    }
    const exhibition = document.querySelector('[data-exhibition]');
    if (exhibition)
    {
        const buttons = Array.from(exhibition.querySelectorAll('[data-exhibit]'));
        const panels = Array.from(exhibition.querySelectorAll('[data-exhibit-panel]'));
        function select(id)
        {
            exhibition.dataset.active = id;
            for (const button of buttons)
            {
                if (button.dataset.exhibit === id) button.setAttribute('aria-current', 'true');
                else button.removeAttribute('aria-current');
            }
            for (const panel of panels) panel.hidden = panel.dataset.exhibitPanel !== id;
        }
        function fromHash()
        {
            const id = location.hash.slice(1);
            const panel = panels.find(item => item.id === id);
            if (panel) select(panel.dataset.exhibitPanel);
            else if (!id || id === 'workspace') select('build');
        }
        select('build');
        for (const button of buttons) button.addEventListener('click', event =>
        {
            if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
            event?.preventDefault();
            select(button.dataset.exhibit);
            const panel = panels.find(item => item.dataset.exhibitPanel === button.dataset.exhibit);
            if (panel && typeof history !== 'undefined') history.replaceState(null, '', '#' + panel.id);
        });
        // Select before the shared header's section navigation, including repeated same-hash links.
        document.addEventListener?.('click', event =>
        {
            if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const link = event.target.closest?.('a[href]');
            if (!link || exhibition.contains?.(link) || link.hasAttribute('download') ||
                (link.target && link.target.toLowerCase() !== '_self')) return;
            const url = new URL(link.href, location.href);
            if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
            const panel = panels.find(item => '#' + item.id === url.hash);
            if (panel) select(panel.dataset.exhibitPanel);
            else if (url.hash === '#workspace') select('build');
        });
        window.addEventListener('hashchange', fromHash);
        fromHash();

        const dialog = document.querySelector('[data-capture-dialog]');
        if (dialog && typeof dialog.showModal === 'function')
        {
            const imageContainer = dialog.querySelector('[data-capture-image]');
            const close = dialog.querySelector('[data-capture-close]');
            const zoom = dialog.querySelector('[data-capture-zoom]');
            let opener = null;
            for (const link of exhibition.querySelectorAll('[data-view-capture]')) link.addEventListener('click', event =>
            {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                opener = link;
                const image = document.createElement('img');
                const thumbnail = link.querySelector('img');
                image.src = link.href;
                image.alt = thumbnail.alt;
                image.width = thumbnail.width;
                image.height = thumbnail.height;
                imageContainer.replaceChildren(image);
                dialog.dataset.zoom = 'false';
                zoom.setAttribute('aria-pressed', 'false');
                dialog.showModal();
                document.body.classList.add('capture-viewer-open');
                close.focus();
            });
            zoom.addEventListener('click', () =>
            {
                const active = dialog.dataset.zoom !== 'true';
                dialog.dataset.zoom = String(active);
                zoom.setAttribute('aria-pressed', String(active));
            });
            close.addEventListener('click', () => dialog.close());
            dialog.addEventListener('close', () =>
            {
                document.body.classList.remove('capture-viewer-open');
                opener?.focus();
                imageContainer.replaceChildren();
                opener = null;
            });
        }
    }
    const board = document.querySelector('[data-board]');
    if (board)
    {
        const cards = Array.from(board.querySelectorAll('[data-board-card]'));
        const panels = Array.from(board.querySelectorAll('[data-board-panel]'));
        const scene = board.querySelector('.concept-board__cards');
        const connections = board.querySelector('[data-board-connections]');
        const order = ['anna', 'record', 'spouse', 'note', 'place'];
        // Evidence relations, not a prescribed reading order. A tentative
        // connection to the portrait must never imply a verified identity.
        const edges = [
            ['anna', 'record', false],
            ['record', 'spouse', true],
            ['record', 'place', false],
            ['record', 'note', false],
            ['spouse', 'note', true],
            ['note', 'place', false]
        ];
        const inspected = new Set();
        function select(id, reveal = false)
        {
            inspected.add(id);
            const related = edges.filter(edge => edge[0] === id || edge[1] === id);
            for (const card of cards)
            {
                const key = card.dataset.boardCard;
                card.disabled = false;
                card.setAttribute('aria-pressed', String(key === id));
                card.setAttribute('data-related', String(related.some(edge => edge.includes(key) && key !== id)));
                card.setAttribute('data-inspected', String(inspected.has(key)));
            }
            for (const panel of panels) panel.hidden = panel.dataset.boardPanel !== id;
            connections.replaceChildren();
            if (reveal) drawConnections(id, related);
        }
        function drawConnections(id, related)
        {
            if (!scene.clientWidth || !scene.clientHeight || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
            const bounds = scene.getBoundingClientRect();
            const center = key =>
            {
                const rect = cards.find(card => card.dataset.boardCard === key).getBoundingClientRect();
                return [rect.left + rect.width / 2 - bounds.left, rect.top + rect.height / 2 - bounds.top];
            };
            const from = center(id);
            connections.setAttribute('viewBox', '0 0 ' + scene.clientWidth + ' ' + scene.clientHeight);
            for (const [a, b, tentative] of related)
            {
                const to = center(a === id ? b : a);
                const bend = Math.min(24, Math.hypot(to[0] - from[0], to[1] - from[1]) * .08);
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('d', 'M' + from.join(' ') + ' Q' + ((from[0] + to[0]) / 2) + ' ' + ((from[1] + to[1]) / 2 - bend) + ' ' + to.join(' '));
                path.setAttribute('class', 'concept-board__connection' + (tentative ? ' concept-board__connection--tentative' : ''));
                connections.append(path);
            }
        }
        if (connections && scene && order.every(id => cards.some(card => card.dataset.boardCard === id)))
        {
            board.dataset.boardReady = 'true';
            for (const card of cards) card.addEventListener('click', () => select(card.dataset.boardCard, true));
            window.addEventListener('resize', () => connections.replaceChildren());
            // Only the architectural raster layers move, by at most two
            // pixels; the actual evidence controls remain stable.
            const parallax = window.matchMedia?.('(min-width: 1101px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
            scene.addEventListener('pointermove', event =>
            {
                if (!parallax?.matches || event.pointerType !== 'mouse') return;
                const rect = scene.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                scene.style.setProperty('--scene-x', ((event.clientX - rect.left) / rect.width * 4 - 2) + 'px');
                scene.style.setProperty('--scene-y', ((event.clientY - rect.top) / rect.height * 4 - 2) + 'px');
            });
            scene.addEventListener('pointerleave', () =>
            {
                scene.style.setProperty('--scene-x', '0px');
                scene.style.setProperty('--scene-y', '0px');
            });
            select('anna');
        }
    }
})();
