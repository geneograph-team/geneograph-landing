import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile('build/redesign/assets/about.js', 'utf8');
const css = await readFile('build/redesign/assets/about.css', 'utf8');
assert.match(css, /\.about-principles__art \{[^}]*align-self: center;/);
assert.match(css, /\.about-principles__art img \{ display: block; width: 100%; height: auto; \}/);
assert.doesNotMatch(css, /\.about-principles__art img \{[^}]*aspect-ratio:/);
const template = await readFile('build/pages/about.njk', 'utf8');
assert.match(template, /concept-practice\.webp" width="1672" height="941"/);
function scenario(initialReduced = false, initialDesktop = true, initialWide = false)
{
    const nodes = [...template.matchAll(/data-shard="([^"]+)" data-shard-wide="([^"]+)"/g)].map(match =>
        ({ dataset: { shard: match[1], shardWide: match[2] }, attrs: {}, setAttribute(k,v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } }));
    const stage = { attrs: {}, setAttribute(k,v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
    const callbacks = {};
    let top = 76;
    const panel = { offsetHeight: 660, getBoundingClientRect: () => ({ left: 240, top: top + 40, width: 1320, height: 660 }) };
    const art = {
        offsetHeight: 300, offsetTop: 140,
        getBoundingClientRect: () => ({ top: top + 140 }),
        querySelector: () => ({ getBoundingClientRect: () => ({ left: 200, top: top + 120, width: 740 }) })
    };
    const hero = {
        dataset: {}, offsetHeight: 1330, querySelectorAll: () => nodes,
        querySelector(s) {
            if (s === '[data-shard-stage]') return stage;
            if (s === '.about-hero__copy') return { getBoundingClientRect: () => ({ left: 970, right: 1480, top: top + 110, bottom: top + 620 }) };
            return s.includes('inner') ? panel : art;
        },
        getBoundingClientRect: () => ({ top, left: 0, width: 1800 })
    };
    const query = matches => ({ matches, addEventListener(name,fn) { this.change = fn; } });
    const queries = { reduce: query(initialReduced), desktop: query(initialDesktop), wide: query(initialWide) };
    const document = { querySelector(s) { return s === '[data-about-hero]' ? hero : { offsetHeight: 76 }; } };
    const window = { innerHeight: 800, getComputedStyle() { return { paddingBottom: '70px' }; }, matchMedia(s) { return s.includes('reduce') ? queries.reduce : s.includes('1121px') ? queries.wide : queries.desktop; }, addEventListener(name,fn) { callbacks[name] = fn; }, requestAnimationFrame(fn) { fn(); } };
    vm.runInNewContext(source, { document, window });
    return { hero, nodes, stage, queries, move(y) { top = y; callbacks.scroll(); } };
}
const desktop = scenario();
assert.equal(desktop.hero.dataset.aboutMotion, 'true');
assert.equal(desktop.hero.dataset.aboutScattered, 'true');
assert.equal(desktop.nodes.length, 19);
assert.match(desktop.stage.attrs.transform, /scale\(1\)/);
assert.match(desktop.nodes[0].attrs.transform, /^translate\(7\.85 -119\.75\)/);
desktop.move(76 - 370);
assert.equal(desktop.hero.dataset.aboutScattered, 'true');
desktop.move(76 - 300);
assert.match(desktop.nodes[0].attrs.transform, /^translate\(3\.925 -59\.875\)/);
desktop.move(76 - 600);
assert.ok(desktop.nodes.every(node => !node.attrs.transform));
assert.equal(desktop.hero.dataset.aboutScattered, 'false');
assert.match(desktop.stage.attrs.transform, /scale\(1\.24\)/);
desktop.move(76);
assert.match(desktop.nodes[0].attrs.transform, /^translate\(7\.85 -119\.75\)/);
desktop.queries.reduce.matches = true;
desktop.queries.reduce.change();
assert.equal(desktop.hero.dataset.aboutMotion, 'false');
assert.equal(desktop.hero.dataset.aboutScattered, 'false');
assert.equal(desktop.stage.attrs.transform, undefined);
assert.ok(desktop.nodes.every(node => !node.attrs.transform));
desktop.queries.reduce.matches = false;
desktop.queries.reduce.change();
assert.match(desktop.nodes[0].attrs.transform, /^translate\(7\.85 -119\.75\)/);
const reduced = scenario(true);
assert.ok(reduced.nodes.every(node => !node.attrs.transform));
const mobile = scenario(false, false);
assert.match(mobile.nodes[0].attrs.transform, /^translate\(7\.85 -119\.75\)/);
mobile.move(76 - 97.5);
assert.match(mobile.nodes[0].attrs.transform, /^translate\(3\.925 -59\.875\)/);
mobile.move(-400);
assert.ok(mobile.nodes.every(node => !node.attrs.transform));
const spread = scenario(false, true, true);
const xy = node => node.attrs.transform.match(/^translate\(([^ ]+) ([^)]+)\)/).slice(1).map(Number);
const first = xy(spread.nodes[0]);
const far = xy(spread.nodes[14]);
// In the 1800px fixture the rightmost satellite starts well beyond the
// left artwork column, and the upper and lower satellites span the panel.
assert.ok(far[0] > 1000);
assert.ok(first[1] < -200);
assert.ok(xy(spread.nodes[15])[1] > 300);
spread.move(76 - 300);
assert.ok(Math.abs(xy(spread.nodes[0])[0] - first[0] / 2) < .001);
assert.ok(Math.abs(xy(spread.nodes[0])[1] - first[1] / 2) < .001);
spread.move(76 - 600);
assert.ok(spread.nodes.every(node => !node.attrs.transform));
assert.equal(spread.hero.dataset.aboutScattered, 'false');
spread.move(76);
spread.queries.wide.matches = false;
spread.queries.wide.change();
assert.match(spread.nodes[0].attrs.transform, /^translate\(7\.85 -119\.75\)/);
spread.queries.wide.matches = true;
spread.queries.wide.change();
assert.ok(xy(spread.nodes[14])[0] > 1000);
spread.queries.reduce.matches = true;
spread.queries.reduce.change();
assert.ok(spread.nodes.every(node => !node.attrs.transform));
assert.doesNotMatch(template, /<g data-shard="[^"]+"[^>]*transform=/);
assert.match(css, /\.about-hero__art \{ width: 120%; margin-inline: -10%; \}/);
assert.match(css, /\.about-hero__copy > :is\(h1, p\)::before\s*\{/);
assert.match(css, /height: 600px/);
assert.match(css, /grid-template-areas: "title essay" "question essay"/);
assert.match(css, /grid-template-areas: "title copy" "actions copy"/);
assert.match(css, /grid-template-areas: "title" "essay" "question"/);
assert.match(css, /grid-template-areas: "title" "copy" "actions"/);
assert.match(template, /class="about-principles__lead"/);
assert.match(css, /overflow: clip;/);
assert.match(css, /@media \(min-width: 900px\) and \(min-height: 700px\) and \(prefers-reduced-motion: no-preference\)/);
assert.match(css, /@media \(max-width: 700px\)/);
const polygons = [...template.matchAll(/<clipPath id="about-shard-\d+"><polygon points="([^"]+)"/g)]
    .map(match => match[1].split(' ').map(point => point.split(',').map(Number)));
const area = points => Math.abs(points.reduce((sum, point, i) =>
{
    const next = points[(i + 1) % points.length];
    return sum + point[0] * next[1] - point[1] * next[0];
}, 0)) / 2;
const areas = polygons.map(area);
assert.equal(polygons.length, desktop.nodes.length);
assert.ok(Math.abs(areas.reduce((sum, value) => sum + value, 0) - 480000) < 10);
assert.ok(Math.max(...areas) / Math.min(...areas) > 20);
assert.equal((template.match(/<image\b/g) || []).length, 1);
assert.equal((template.match(/<use href="#about-master"/g) || []).length, 20);
assert.match(template, /href="\/redesign\/about-research\.webp"/);
assert.match(css, /\.about-shards__pieces \{ display: none; \}/);
console.log('About master artwork, fracture coverage, scroll assembly and reduced motion passed');
