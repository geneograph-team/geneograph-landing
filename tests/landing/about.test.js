import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile('src/pages/about/about.js', 'utf8');
const css = await readFile('src/pages/about/about.css', 'utf8');
assert.doesNotMatch(css, /\.about-principles__art img \{[^}]*aspect-ratio:/);
const template = await readFile('src/pages/about/about.njk', 'utf8');
assert.match(template, /about-practice\.webp" width="1672" height="941"/);
function scenario(initialReduced = false, initialWide = false, { artTop = 140, scrollY = 0 } = {})
{
    const nodes = [...template.matchAll(/data-shard="([^"]+)" data-shard-wide="([^"]+)"/g)].map(match =>
        ({ dataset: { shard: match[1], shardWide: match[2] }, attrs: {}, setAttribute(k,v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } }));
    const stage = { attrs: {}, setAttribute(k,v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
    const callbacks = {};
    const frames = [];
    let top = 76 - scrollY;
    const panel = { getBoundingClientRect: () => ({ left: 240, top: top + 40, width: 1320, height: 660 }) };
    const art = {
        getBoundingClientRect: () => ({ top: top + artTop, height: 300 }),
        querySelector: () => ({ getBoundingClientRect: () => ({ left: 200, top: top + 120, width: 740 }) })
    };
    const hero = {
        dataset: {}, querySelectorAll: () => nodes,
        querySelector(s) {
            if (s === '[data-shard-stage]') return stage;
            if (s === '.about-hero__copy') return { getBoundingClientRect: () => ({ left: 970, right: 1480, top: top + 110, bottom: top + 620 }) };
            return s.includes('inner') ? panel : art;
        },
        getBoundingClientRect: () => ({ top, left: 0, width: 1800 })
    };
    const query = matches => ({ matches, addEventListener(name,fn) { this.change = fn; } });
    const queries = { reduce: query(initialReduced), wide: query(initialWide) };
    const document = { querySelector: () => hero };
    const window = {
        innerHeight: 800, scrollY,
        matchMedia: s => s.includes('reduce') ? queries.reduce : queries.wide,
        addEventListener(name, fn) { callbacks[name] = fn; },
        removeEventListener(name, fn) { if (callbacks[name] === fn) delete callbacks[name]; },
        requestAnimationFrame(fn) { frames.push(fn); }
    };
    vm.runInNewContext(source, { document, window });
    return {
        hero, nodes, stage, queries, callbacks, frames,
        scroll(y) { top = y; callbacks.scroll?.(); },
        // Runs the frames waiting now, as the browser would at this moment.
        frame(now) { for (const fn of frames.splice(0)) fn(now); }
    };
}
const xy = node => node.attrs.transform.match(/^translate\(([^ ]+) ([^)]+)\)/).slice(1).map(Number);
const close = (value, expected) => assert.ok(Math.abs(value - expected) < .001, value + ' is not ' + expected);
const page = scenario();
assert.equal(page.hero.dataset.aboutScattered, 'true');
assert.equal(page.nodes.length, 19);
assert.match(page.stage.attrs.transform, /scale\(1\)/);
assert.deepEqual(xy(page.nodes[0]), [7.85, -119.75]);
// Nothing moves until the visitor scrolls; then one scroll is enough.
assert.equal(page.frames.length, 0);
page.scroll(70);
assert.equal(page.callbacks.scroll, undefined);
page.frame(1000);
assert.deepEqual(xy(page.nodes[0]), [7.85, -119.75]);
page.frame(1900);
close(xy(page.nodes[0])[0], 7.85 * .3125);
assert.equal(page.hero.dataset.aboutScattered, 'true');
page.frame(2800);
assert.ok(page.nodes.every(node => !node.attrs.transform));
assert.equal(page.hero.dataset.aboutScattered, 'false');
assert.match(page.stage.attrs.transform, /scale\(1\.24\)/);
assert.equal(page.frames.length, 0);
// Scrolling back or resizing leaves the assembled artwork alone.
page.scroll(76);
page.callbacks.resize();
page.frame(5000);
assert.ok(page.nodes.every(node => !node.attrs.transform));
// Below the fold, the assembly waits for the artwork.
const low = scenario(false, false, { artTop: 700 });
low.scroll(70);
assert.equal(low.frames.length, 0);
low.scroll(-200);
assert.equal(low.frames.length, 1);
// A restored position has nothing left to play.
const restored = scenario(false, false, { scrollY: 900 });
assert.equal(restored.hero.dataset.aboutScattered, 'false');
restored.scroll(-900);
assert.equal(restored.frames.length, 0);
const reduced = scenario(true);
assert.equal(reduced.hero.dataset.aboutScattered, 'false');
assert.equal(reduced.stage.attrs.transform, undefined);
assert.ok(reduced.nodes.every(node => !node.attrs.transform));
reduced.queries.reduce.matches = false;
reduced.queries.reduce.change();
assert.deepEqual(xy(reduced.nodes[0]), [7.85, -119.75]);
const spread = scenario(false, true);
const first = xy(spread.nodes[0]);
const far = xy(spread.nodes[14]);
// In the 1800px fixture the rightmost satellite starts well beyond the
// left artwork column, and the upper and lower satellites span the panel.
assert.ok(far[0] > 1000);
assert.ok(first[1] < -200);
assert.ok(xy(spread.nodes[15])[1] > 300);
spread.queries.wide.matches = false;
spread.queries.wide.change();
assert.deepEqual(xy(spread.nodes[0]), [7.85, -119.75]);
spread.queries.wide.matches = true;
spread.queries.wide.change();
assert.ok(xy(spread.nodes[14])[0] > 1000);
spread.scroll(70);
spread.frame(0);
spread.frame(900);
close(xy(spread.nodes[0])[0], first[0] * .3125);
close(xy(spread.nodes[0])[1], first[1] * .3125);
spread.frame(1800);
assert.ok(spread.nodes.every(node => !node.attrs.transform));
assert.doesNotMatch(template, /<g data-shard="[^"]+"[^>]*transform=/);
assert.match(css, /overflow: clip;/);
assert.doesNotMatch(css, /position: sticky/);
const polygons = [...template.matchAll(/<clipPath id="about-shard-\d+"><polygon points="([^"]+)"/g)]
    .map(match => match[1].split(' ').map(point => point.split(',').map(Number)));
const area = points => Math.abs(points.reduce((sum, point, i) =>
{
    const next = points[(i + 1) % points.length];
    return sum + point[0] * next[1] - point[1] * next[0];
}, 0)) / 2;
const areas = polygons.map(area);
assert.equal(polygons.length, page.nodes.length);
assert.ok(Math.abs(areas.reduce((sum, value) => sum + value, 0) - 480000) < 10);
assert.ok(Math.max(...areas) / Math.min(...areas) > 20);
assert.equal((template.match(/<image\b/g) || []).length, 1);
assert.equal((template.match(/<use href="#about-master"/g) || []).length, 20);
assert.match(template, /href="\/assets\/images\/about\/about-research\.webp"/);
assert.match(css, /\.about-shards__pieces \{[^}]*display: none/);
console.log('About master artwork, fracture coverage, self-playing assembly and reduced motion passed');
