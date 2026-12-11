// Maps files in src/ to the paths they are published at in bin/.
// Templates (.njk, .11tydata.js) are rendered by Eleventy, not copied.
// Page, core, shared and image files publish under /assets/; the logo and
// third-party notices keep their root paths.

export const localTestOnly = ['pages/showcase/showcase.css'];

export function isTemplate(source)
{
    return source.endsWith('.njk') || source.endsWith('.11tydata.js');
}

export function publishedPath(source)
{
    if (isTemplate(source)) return null;
    if (source.startsWith('pages/')) return 'assets/' + source.slice('pages/'.length);
    if (/^(core|shared|images)\//.test(source)) return 'assets/' + source;
    return source;
}
