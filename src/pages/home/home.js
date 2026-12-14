(function ()
{
    document.documentElement.dataset.homeReady = 'true';
    const cover = document.querySelector('.cover');
    if (cover && typeof window.matchMedia === 'function')
    {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        let pending = false;
        function updateCover()
        {
            cover.style.setProperty('--cover-scroll', (reduced.matches ? 0 : Math.min(22, Math.max(0, window.scrollY) * .045)) + 'px');
        }
        window.addEventListener('scroll', () =>
        {
            if (pending) return;
            pending = true;
            window.requestAnimationFrame(() => { pending = false; updateCover(); });
        }, { passive: true });
        if (reduced.addEventListener) reduced.addEventListener('change', updateCover);
        else if (reduced.addListener) reduced.addListener(updateCover);
        updateCover();
    }
    // The panels meet and the thread runs when most of the artwork is in view.
    // Once out of view it resets, ready to play again: below the screen as
    // soon as the artwork has left, above it only with the rule that follows.
    // Scrolling only starts it; the styles own the motion.
    const thread = document.querySelector('.thread');
    const artwork = thread?.querySelector('.thread__scene');
    if (artwork && typeof IntersectionObserver === 'function')
    {
        thread.dataset.threadState = 'apart';
        const observer = new IntersectionObserver(entries =>
        {
            for (const entry of entries)
            {
                if (entry.target === artwork && entry.intersectionRatio >= .6) thread.dataset.threadState = 'joined';
                else if (!entry.isIntersecting && (entry.target === thread || entry.boundingClientRect.top > 0)) thread.dataset.threadState = 'apart';
            }
        }, { threshold: [0, .6] });
        observer.observe(thread);
        observer.observe(artwork);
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
        let pointed = null;
        let pause;

        function textKey(id)
        {
            if (id !== 'photo') return id;
            if (turned) return 'back';
            if (!seen) return 'photo';
            return evidence.every(name => opened.has(name)) ? 'photoLikely' : 'photoAgain';
        }
        // Silver talks about what is in hand, then comes back to his opening line,
        // or to his conclusion once the back and all three clues have been seen.
        function voiceKey()
        {
            if (evidence.includes(pointed)) return pointed;
            if (turned) return 'back';
            if (pointed === 'cat') return seen ? 'again' : 'cat';
            return textKey('photo') === 'photoLikely' ? 'likely' : 'start';
        }
        // A short wait lets the pointer cross the scene without setting him off.
        // Behind the viewer he stays quiet and catches up when it closes.
        function speak(wait)
        {
            clearTimeout(pause);
            pause = setTimeout(() =>
            {
                if (viewer.open) return;
                const key = voiceKey();
                for (const line of voices) line.hidden = line.dataset.voice !== key;
            }, wait);
        }
        function point(target)
        {
            pointed = target;
            speak(250);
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
        function pickUp(id)
        {
            showThread(id);
            point(id);
        }
        function letGo()
        {
            hideThread();
            point(null);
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
        // The side in view turns to its edge, then the other one opens from there.
        function turnOver()
        {
            turned = !turned;
            if (!turned) seen = true;
            update();
            speak(0);
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const turn = angle => 'perspective(1600px) rotateY(' + angle + 'deg)';
            const away = turned ? -90 : 90;
            for (const photo of [items.photo.node, previews.photo])
            {
                const sides = [photo.querySelector('.clue__front'), photo.querySelector('.clue__reverse')];
                for (const side of sides) for (const running of side.getAnimations()) running.cancel();
                const [leaving, arriving] = turned ? sides : sides.reverse();
                leaving.animate([{ transform: turn(0), visibility: 'visible' }, { transform: turn(away), visibility: 'visible' }],
                    { duration: 300, easing: 'cubic-bezier(.5, 0, .9, .6)' });
                arriving.animate([{ transform: turn(-away), visibility: 'hidden' }, { transform: turn(0), visibility: 'visible' }],
                    { delay: 300, duration: 450, fill: 'backwards', easing: 'cubic-bezier(.1, .5, .3, 1)' });
            }
        }
        function openClue(id)
        {
            current = id;
            opened.add(id);
            letGo();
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
            node.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') pickUp(id); });
            node.addEventListener('pointerleave', letGo);
            node.addEventListener('focus', () => { if (node.matches(':focus-visible')) pickUp(id); });
            node.addEventListener('blur', letGo);
            node.addEventListener('click', () => openClue(id));
        }
        for (const cat of items.photo.node.querySelectorAll('[data-cat]'))
        {
            cat.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') point('cat'); });
            cat.addEventListener('pointerleave', () => point('photo'));
        }
        for (const button of discover.querySelectorAll('[data-open-clue]')) button.addEventListener('click', () => openClue(button.dataset.openClue));
        for (const button of turns) button.addEventListener('click', turnOver);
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
            speak(250);
        });
        // Out of view the story starts over, like the Thread above it.
        if (typeof IntersectionObserver === 'function')
        {
            new IntersectionObserver(entries =>
            {
                if (entries.at(-1).isIntersecting || viewer.open) return;
                turned = seen = false;
                opened.clear();
                letGo();
                update();
                speak(0);
            }).observe(discover);
        }
        discover.dataset.discoverReady = 'true';
        update();
    }
})();
