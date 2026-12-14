(function ()
{
    document.documentElement.dataset.homeReady = 'true';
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
            // Switching outcomes is in-page state; it leaves the address unchanged.
            select(button.dataset.exhibit);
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
            const caption = dialog.querySelector('[data-capture-caption]');
            let opener = null;
            for (const link of document.querySelectorAll('[data-view-capture]')) link.addEventListener('click', event =>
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
                if (caption) caption.textContent = image.alt;
                dialog.showModal();
                document.body.classList.add('capture-viewer-open');
                close.focus();
            });
            close.addEventListener('click', () => dialog.close());
            // A click on the dimmed page around the viewer closes it.
            dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
            dialog.addEventListener('close', () =>
            {
                document.body.classList.remove('capture-viewer-open');
                opener?.focus();
                imageContainer.replaceChildren();
                opener = null;
            });
        }
    }
    const discover = document.querySelector('[data-discover]');
    const viewer = discover?.querySelector('[data-clue-viewer]');
    if (discover && typeof viewer?.showModal === 'function')
    {
        // One thread through the story, in artwork pixels. Every item has its
        // own tie points for the stretch that arrives and the one that leaves,
        // so the two never meet or cross.
        const story = {
            photo: { next: 'record', curve: [[828, 215], [945, 346], [1085, 326], [1188, 214]] },
            record: { next: 'place', curve: [[1190, 405], [1090, 372], [1012, 430], [1022, 566]] },
            place: { next: 'note', curve: [[1126, 664], [1168, 712], [1192, 700], [1246, 618]] },
            note: { next: 'photo', curve: [[1246, 500], [1120, 534], [960, 534], [828, 492]] }
        };
        const evidence = ['record', 'place', 'note'];
        const room = discover.querySelector('[data-room]');
        const strands = discover.querySelector('[data-thread-strands]');
        const texts = Array.from(discover.querySelectorAll('[data-clue-text]'));
        const voices = Array.from(discover.querySelectorAll('[data-voice]'));
        const turns = Array.from(discover.querySelectorAll('[data-turn]'));
        const media = viewer.querySelector('[data-clue-media]');
        const closeButton = viewer.querySelector('[data-clue-close]');
        const follow = viewer.querySelector('[data-follow]');
        const items = Object.fromEntries(Object.keys(story).map(id =>
        {
            const node = room.querySelector('[data-clue="' + id + '"]');
            return [id, { node, name: node.querySelector('strong').textContent, caption: node.querySelector('[data-caption]') }];
        }));
        const opened = new Set();
        let turned = false;
        let seen = false;
        let current = null;

        function textKey(id)
        {
            if (id !== 'photo') return id;
            if (turned) return 'back';
            if (!seen) return 'photo';
            return evidence.every(name => opened.has(name)) ? 'photoLikely' : 'photoAgain';
        }
        function reason(id, neighbour)
        {
            return items[id].caption.getAttribute('data-reason-' + neighbour);
        }
        // Points along the curve, moved sideways in a fine twist for the two plies.
        function twist([a, b, c, d], phase, width)
        {
            const points = [];
            for (let index = 0; index <= 140; index++)
            {
                const t = index / 140;
                const u = 1 - t;
                const at = axis => u * u * u * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t * t * t * d[axis];
                const slope = axis => 3 * u * u * (b[axis] - a[axis]) + 6 * u * t * (c[axis] - b[axis]) + 3 * t * t * (d[axis] - c[axis]);
                const length = Math.hypot(slope(0), slope(1)) || 1;
                const offset = Math.sin(t * 92 + phase) * width;
                points.push((at(0) - slope(1) / length * offset).toFixed(1) + ' ' + (at(1) + slope(0) / length * offset).toFixed(1));
            }
            return 'M' + points.join('L');
        }
        function drawStretch(curve)
        {
            const line = twist(curve, 0, 0);
            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            for (const [name, shape] of [
                ['shadow', line], ['halo', line], ['glow', line],
                ['ply', twist(curve, 0, 1.1)], ['ply', twist(curve, Math.PI, 1.1)], ['gleam', line]
            ])
            {
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('d', shape);
                path.setAttribute('pathLength', '1');
                path.setAttribute('class', 'discover__strand discover__strand--' + name);
                group.append(path);
            }
            strands.append(group);
        }
        function hideThread()
        {
            strands.replaceChildren();
            room.classList.remove('is-linking');
            for (const { node, caption } of Object.values(items))
            {
                node.classList.remove('is-active', 'is-linked');
                caption.textContent = caption.dataset.type;
            }
        }
        // Each item has two neighbours; both say what connects them to it.
        function showThread(id)
        {
            hideThread();
            room.classList.add('is-linking');
            items[id].node.classList.add('is-active');
            for (const [from, { next, curve }] of Object.entries(story))
            {
                if (from !== id && next !== id) continue;
                const other = from === id ? next : from;
                drawStretch(curve);
                items[other].node.classList.add('is-linked');
                items[other].caption.textContent = reason(other, id);
            }
        }
        function copyOf(id, className)
        {
            const copy = document.createElement('div');
            copy.className = 'clue clue--' + id + (className ? ' ' + className : '');
            copy.append(...Array.from(items[id].node.childNodes, node => node.cloneNode(true)));
            return copy;
        }
        // Each preview is copied once and takes its pictures as soon as the scene
        // has them, so opening it never waits for another download.
        const previews = Object.fromEntries(Object.entries(items).map(([id, { node }]) =>
        {
            const preview = copyOf(id);
            // Touch and keyboard reach the names here; in the scene the whole photograph is one button.
            for (const person of preview.querySelectorAll('.clue__person')) person.setAttribute('tabindex', '0');
            const pictures = preview.querySelectorAll('img');
            node.querySelectorAll('img').forEach((picture, index) =>
            {
                const keep = () => { pictures[index].loading = 'eager'; };
                if (picture.naturalWidth) keep();
                else picture.addEventListener('load', keep, { once: true });
            });
            return [id, preview];
        }));
        function update()
        {
            const voice = { photo: 'start', back: 'back', photoAgain: 'again', photoLikely: 'likely' }[textKey('photo')];
            for (const line of voices) line.hidden = line.dataset.voice !== voice;
            for (const photo of discover.querySelectorAll('.clue--photo'))
            {
                photo.classList.toggle('is-turned', turned);
                photo.classList.toggle('is-seen', seen);
            }
            for (const button of turns)
            {
                const text = turned ? button.dataset.again : button.dataset.over;
                const label = button.querySelector('[data-turn-label]');
                if (label)
                {
                    label.textContent = text;
                    button.hidden = current !== 'photo';
                }
                else
                {
                    button.title = text;
                    button.setAttribute('aria-label', text);
                }
            }
            if (!current) return;
            const key = textKey(current);
            for (const text of texts) text.hidden = text.dataset.clueText !== key;
            viewer.setAttribute('aria-labelledby', 'clue-' + key);
            const { next } = story[current];
            follow.querySelector('[data-follow-name]').textContent = items[next].name;
            follow.querySelector('[data-follow-reason]').textContent = reason(next, current);
        }
        function openClue(id)
        {
            current = id;
            opened.add(id);
            hideThread();
            media.replaceChildren(previews[id]);
            update();
            if (!viewer.open) viewer.showModal();
            document.body.classList.add('capture-viewer-open');
            viewer.scrollTop = 0;
        }

        viewer.querySelector('[data-clue-panel]').prepend(discover.querySelector('[data-clue-texts]'));
        for (const thumb of discover.querySelectorAll('[data-clue-thumb]')) thumb.append(copyOf(thumb.dataset.clueThumb, 'clue--thumb'));
        for (const [id, { node }] of Object.entries(items))
        {
            node.disabled = false;
            node.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') showThread(id); });
            node.addEventListener('pointerleave', hideThread);
            node.addEventListener('focus', () => { if (node.matches(':focus-visible')) showThread(id); });
            node.addEventListener('blur', hideThread);
            node.addEventListener('click', () => openClue(id));
        }
        for (const button of discover.querySelectorAll('[data-open-clue]')) button.addEventListener('click', () => openClue(button.dataset.openClue));
        for (const button of turns) button.addEventListener('click', () =>
        {
            turned = !turned;
            if (!turned) seen = true;
            update();
        });
        follow.addEventListener('click', () =>
        {
            openClue(story[current].next);
            closeButton.focus();
        });
        closeButton.addEventListener('click', () => viewer.close());
        // A click on the dimmed page around the viewer closes it.
        viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
        viewer.addEventListener('close', () =>
        {
            current = null;
            document.body.classList.remove('capture-viewer-open');
        });
        discover.dataset.discoverReady = 'true';
        update();
    }
})();
