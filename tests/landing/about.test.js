import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile('build/redesign/assets/about.js', 'utf8');
const css = await readFile('build/redesign/assets/about.css', 'utf8');
const template = await readFile('build/pages/about.njk', 'utf8');
function scenario(initialReduced = false, initialDesktop = true)
{
    const nodes = [...template.matchAll(/data-shard="([^"]+)"/g)].map(match =>
        ({ dataset: { shard: match[1] }, attrs: {}, setAttribute(k,v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } }));
    const stage = { attrs: {}, setAttribute(k,v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
    const callbacks = {};
    let top = 76;
    const hero = { dataset: {}, offsetHeight: 1030, querySelectorAll: () => nodes, querySelector(s) { if (s === '[data-shard-stage]') return stage; return s.includes('inner') ? { offsetHeight: 660 } : { offsetHeight: 300, offsetTop: 140, getBoundingClientRect: () => ({ top: top + 140 }) }; }, getBoundingClientRect: () => ({ top }) };
    const queries = { reduce: { matches: initialReduced, addEventListener(name,fn) { this.change = fn; } }, desktop: { matches: initialDesktop, addEventListener(name,fn) { this.change = fn; } } };
    const document = { querySelector(s) { return s === '[data-about-hero]' ? hero : { offsetHeight: 76 }; } };
    const window = { innerHeight: 800, matchMedia(s) { return s.includes('reduce') ? queries.reduce : queries.desktop; }, addEventListener(name,fn) { callbacks[name] = fn; }, requestAnimationFrame(fn) { fn(); } };
    vm.runInNewContext(source, { document, window });
    return { hero, nodes, stage, queries, move(y) { top = y; callbacks.scroll(); } };
}
const desktop = scenario();
assert.equal(desktop.hero.dataset.aboutMotion, 'true');
assert.equal(desktop.hero.dataset.aboutScattered, 'true');
assert.equal(desktop.nodes.length, 19);
assert.match(desktop.stage.attrs.transform, /scale\(1\)/);
assert.match(desktop.nodes[0].attrs.transform, /^translate\(7\.85 -119\.75\)/);
desktop.move(76 - 185);
assert.match(desktop.nodes[0].attrs.transform, /^translate\(3\.925 -59\.875\)/);
desktop.move(76 - 370);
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
assert.doesNotMatch(template, /<g data-shard="[^"]+"[^>]*transform=/);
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
