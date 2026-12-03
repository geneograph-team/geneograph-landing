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
    const callbacks = {};
    let top = 76;
    const hero = { dataset: {}, offsetHeight: 1030, querySelectorAll: () => nodes, querySelector(s) { return s.includes('inner') ? { offsetHeight: 660 } : { offsetHeight: 300, offsetTop: 140, getBoundingClientRect: () => ({ top: top + 140 }) }; }, getBoundingClientRect: () => ({ top }) };
    const queries = { reduce: { matches: initialReduced, addEventListener(name,fn) { this.change = fn; } }, desktop: { matches: initialDesktop, addEventListener(name,fn) { this.change = fn; } } };
    const document = { querySelector(s) { return s === '[data-about-hero]' ? hero : { offsetHeight: 76 }; } };
    const window = { innerHeight: 800, matchMedia(s) { return s.includes('reduce') ? queries.reduce : queries.desktop; }, addEventListener(name,fn) { callbacks[name] = fn; }, requestAnimationFrame(fn) { fn(); } };
    vm.runInNewContext(source, { document, window });
    return { hero, nodes, queries, move(y) { top = y; callbacks.scroll(); } };
}
const desktop = scenario();
assert.equal(desktop.hero.dataset.aboutMotion, 'true');
assert.match(desktop.nodes[0].attrs.transform, /^translate\(-38 -28\)/);
desktop.move(76 - 185);
assert.match(desktop.nodes[0].attrs.transform, /^translate\(-19 -14\)/);
desktop.move(76 - 370);
assert.ok(desktop.nodes.every(node => !node.attrs.transform));
desktop.move(76);
assert.match(desktop.nodes[0].attrs.transform, /^translate\(-38 -28\)/);
desktop.queries.reduce.matches = true;
desktop.queries.reduce.change();
assert.equal(desktop.hero.dataset.aboutMotion, 'false');
assert.ok(desktop.nodes.every(node => !node.attrs.transform));
desktop.queries.reduce.matches = false;
desktop.queries.reduce.change();
assert.match(desktop.nodes[0].attrs.transform, /^translate\(-38 -28\)/);
const reduced = scenario(true);
assert.ok(reduced.nodes.every(node => !node.attrs.transform));
const mobile = scenario(false, false);
assert.match(mobile.nodes[0].attrs.transform, /^translate\(-38 -28\)/);
mobile.move(76 - 97.5);
assert.match(mobile.nodes[0].attrs.transform, /^translate\(-19 -14\)/);
mobile.move(-400);
assert.ok(mobile.nodes.every(node => !node.attrs.transform));
assert.doesNotMatch(template, /<g data-shard="[^"]+"[^>]*transform=/);
assert.match(css, /@media \(min-width: 900px\) and \(min-height: 700px\) and \(prefers-reduced-motion: no-preference\)/);
assert.match(css, /@media \(max-width: 700px\)/);
console.log('About scroll assembly, reduced motion and static artwork passed');
