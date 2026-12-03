(function ()
{
    document.documentElement.dataset.conceptReady = 'true';
    const cover = document.querySelector('.cover');
    const bridge = document.querySelector('.thread');
    if (cover && bridge && typeof window.matchMedia === 'function')
    {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        let pending = false;
        function updateMotion()
        {
            const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (window.innerHeight - bridge.getBoundingClientRect().top - 50) / Math.min(window.innerHeight * .58, 460)));
            bridge.style.setProperty('--thread-factor', String(1 - progress));
            bridge.style.setProperty('--thread-clip', ((1 - progress) * 100) + '%');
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
            for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.exhibit === id));
            for (const panel of panels) panel.hidden = panel.dataset.exhibitPanel !== id;
        }
        for (const button of buttons) button.addEventListener('click', () => select(button.dataset.exhibit));
        const fromHash = () => { const id = location.hash.slice(1); if (buttons.some(button => button.id === id)) select(buttons.find(button => button.id === id).dataset.exhibit); };
        window.addEventListener('hashchange', fromHash);
        fromHash();
    }
    const board = document.querySelector('[data-board]');
    if (board)
    {
        const cards = Array.from(board.querySelectorAll('[data-board-card]'));
        const panels = Array.from(board.querySelectorAll('[data-board-panel]'));
        const scene = board.querySelector?.('.concept-board__cards');
        const thread = board.querySelector?.('[data-board-thread]');
        const order = ['anna', 'record', 'spouse', 'note', 'place'];
        let selected = 'record';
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
            const index = order.indexOf(selected), from = Math.max(0, index - 1), to = Math.min(points.length - 1, index + 1);
            let highlight = 'M' + points[from].join(' ');
            for (let i = from + 1; i <= to; i++) highlight += ' ' + curve(points[i - 1], points[i]);
            thread.append(element('path', { d: highlight, class: 'concept-board__highlight' }));
            for (const style of ['shadow', 'cord', 'shine', 'fiber']) thread.append(element('path', { d: path, class: 'concept-board__' + style }));
            points.forEach((point, index) => {
                const [x, y] = point;
                thread.append(element('ellipse', { cx: x + 1.6, cy: y + 2.6, rx: 5.7, ry: 4.4, fill: '#0A102A', opacity: '.48' }));
                thread.append(element('circle', { cx: x, cy: y, r: order[index] === selected ? 5.8 : 5, class: 'concept-board__pin' }));
            });
        }
        if (thread && scene)
        {
            if (typeof ResizeObserver === 'function') new ResizeObserver(drawThread).observe(scene);
            window.addEventListener('load', drawThread);
            window.addEventListener('resize', drawThread);
            drawThread();
        }
        for (const card of cards) card.addEventListener('click', () =>
        {
            selected = card.dataset.boardCard;
            for (const item of cards) item.setAttribute('aria-pressed', String(item === card));
            for (const panel of panels) panel.hidden = panel.dataset.boardPanel !== card.dataset.boardCard;
            drawThread();
        });
    }
})();
