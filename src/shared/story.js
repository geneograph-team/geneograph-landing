// Opens the pictures on the feature story pages in a larger viewer.
(function ()
{
    const viewer = document.querySelector('[data-viewer]');
    if (!viewer || typeof viewer.showModal !== 'function') return;
    const caption = viewer.querySelector('[data-viewer-caption]');
    const container = viewer.querySelector('[data-viewer-image]');
    const size = viewer.querySelector('[data-viewer-size]');

    function setFull(full)
    {
        viewer.toggleAttribute('data-full', full);
        size.textContent = full ? size.dataset.fitLabel : size.dataset.fullLabel;
    }

    for (const button of document.querySelectorAll('[data-view-picture]'))
    {
        button.addEventListener('click', () =>
        {
            const source = button.querySelector('img');
            const image = new Image();
            image.width = Number(source.getAttribute('width'));
            image.height = Number(source.getAttribute('height'));
            image.alt = source.alt;
            image.src = source.src;
            container.replaceChildren(image);
            caption.textContent = button.closest('figure').querySelector('figcaption')?.textContent || source.alt;
            setFull(false);
            viewer.showModal();
            document.body.classList.add('picture-viewer-open');
        });
    }
    size.addEventListener('click', () => setFull(!viewer.hasAttribute('data-full')));
    viewer.querySelector('[data-viewer-close]').addEventListener('click', () => viewer.close());
    // A click on the dimmed page around the viewer closes it.
    viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
    viewer.addEventListener('close', () =>
    {
        document.body.classList.remove('picture-viewer-open');
        container.replaceChildren();
    });
}());
