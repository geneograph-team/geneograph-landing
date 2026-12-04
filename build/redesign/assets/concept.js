(function ()
{
    document.documentElement.dataset.conceptReady = 'true';
    const cover = document.querySelector('.cover');
    const bridge = document.querySelector('.thread');
    const scene = bridge?.querySelector('.thread__scene');
    const track = bridge?.querySelector('.thread__track');
    const band = bridge?.querySelector('.thread__band');
    if (cover && bridge && scene && track && band && typeof window.matchMedia === 'function')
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
            // is taller than the viewport. Measure the non-sticky track so
            // progress continues while the band is briefly held in view.
            const viewport = window.innerHeight;
            const rect = scene.getBoundingClientRect();
            const bandRect = band.getBoundingClientRect();
            const trackRect = track.getBoundingClientRect();
            const sceneOffset = rect.top - bandRect.top;
            const stickyTop = Math.min(0, viewport - bandRect.height);
            bridge.style.setProperty('--thread-sticky-top', stickyTop + 'px');
            const start = viewport - (bandRect.height <= viewport
                ? bandRect.height : sceneOffset + rect.height);
            const runway = Math.max(0, trackRect.height - bandRect.height);
            const available = start + runway + sceneOffset;
            const travel = Math.max(1, Math.min(Math.max(100, Math.min(viewport * .78, 660)), available));
            const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (start - trackRect.top) / travel));
            // Assemble the three crops before the light starts its journey.
            const assembly = Math.min(1, progress / .15);
            const traceProgress = Math.max(0, (progress - .15) / .85);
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
        const scene = board.querySelector?.('.concept-board__cards');
        const thread = board.querySelector?.('[data-board-thread]');
        const order = ['anna', 'record', 'spouse', 'note', 'place'];
        let selected = 'anna';
        function select(id)
        {
            selected = id;
            for (const card of cards)
            {
                card.disabled = false;
                card.setAttribute('aria-pressed', String(card.dataset.boardCard === id));
            }
            for (const panel of panels) panel.hidden = panel.dataset.boardPanel !== id;
            drawThread();
        }
        function drawThread()
        {
            if (!thread || !scene || !scene.clientWidth || !scene.clientHeight) return;
            const bounds = scene.getBoundingClientRect();
            const points = order.map(id => {
                const rect = cards.find(card => card.dataset.boardCard === id).querySelector('.concept-board__anchor').getBoundingClientRect();
                return [rect.left - bounds.left, rect.top - bounds.top];
            });
            const curve = (a, b) => 'Q' + ((a[0] + b[0]) / 2) + ' ' + ((a[1] + b[1]) / 2 + Math.min(7, Math.hypot(b[0] - a[0], b[1] - a[1]) * .025)) + ' ' + b.join(' ');
            let path = 'M' + points[0].join(' ');
            for (let i = 1; i < points.length; i++) path += ' ' + curve(points[i - 1], points[i]);
            thread.setAttribute('viewBox', '0 0 ' + scene.clientWidth + ' ' + scene.clientHeight);
            thread.replaceChildren();
            const ns = 'http://www.w3.org/2000/svg';
            function element(name, attributes)
            {
                const node = document.createElementNS(ns, name);
                for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
                return node;
            }
            const defs = element('defs', {});
            const gradient = element('radialGradient', { id: 'board-pin-face', cx: '30%', cy: '24%', r: '80%' });
            for (const [offset, color] of [['0%', '#F6BE9E'], ['30%', '#B95B46'], ['100%', '#702B24']])
                gradient.append(element('stop', { offset, 'stop-color': color }));
            defs.append(gradient);
            thread.append(defs);
            const index = order.indexOf(selected), from = Math.max(0, index - 1), to = Math.min(points.length - 1, index + 1);
            let highlight = 'M' + points[from].join(' ');
            for (let i = from + 1; i <= to; i++) highlight += ' ' + curve(points[i - 1], points[i]);
            thread.append(element('path', { d: highlight, class: 'concept-board__highlight' }));
            for (const style of ['shadow', 'cord', 'shine', 'fiber']) thread.append(element('path', { d: path, class: 'concept-board__' + style }));
            points.forEach((point, index) => {
                const [x, y] = point;
                thread.append(element('ellipse', { cx: x + 1.6, cy: y + 2.6, rx: 5.7, ry: 4.4, fill: '#0A102A', opacity: '.48' }));
                const active = order[index] === selected;
                thread.append(element('circle', { cx: x, cy: y, r: active ? 5.8 : 5, fill: 'url(#board-pin-face)', stroke: active ? '#FFF8EB' : '#E1A78B', 'stroke-width': active ? 1.15 : .65 }));
                thread.append(element('path', { d: 'M' + (x - 4) + ' ' + (y + 1) + ' Q' + x + ' ' + (y + 5) + ' ' + (x + 4) + ' ' + (y + 1), stroke: '#F2A086', 'stroke-width': '.7' }));
            });
        }
        if (thread && scene && order.every(id => cards.some(card => card.dataset.boardCard === id)))
        {
            board.dataset.boardReady = 'true';
            for (const card of cards) card.addEventListener('click', () => select(card.dataset.boardCard));
            if (typeof ResizeObserver === 'function')
            {
                const observer = new ResizeObserver(drawThread);
                observer.observe(scene);
                for (const card of cards) observer.observe(card);
            }
            window.addEventListener('load', drawThread);
            window.addEventListener('resize', drawThread);
            document.fonts?.ready.then(drawThread);
            select(selected);
        }
    }
})();
