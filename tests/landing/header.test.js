import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Exercise the real header controller with a minimal event-capable DOM.
const source = await readFile('build/redesign/assets/header.js', 'utf8');
const handlers = () => ({ events: {}, addEventListener(name, fn) { this.events[name] = fn; } });
const classList = () => ({ values: new Set(), add(v) { this.values.add(v); }, remove(v) { this.values.delete(v); }, contains(v) { return this.values.has(v); }, toggle(v, on) { on ? this.add(v) : this.remove(v); } });
const document = { ...handlers(), documentElement: { dataset: {}, style: { setProperty(k, v) { this[k] = v; } } }, activeElement: null };
const label = { textContent: '' };
const toggle = { ...handlers(), attrs: {}, setAttribute(k,v) { this.attrs[k]=v; }, querySelector() { return label; }, focus() { document.activeElement=this; }, getClientRects() { return [1]; } };
const summary = { focus() { document.activeElement=this; }, getClientRects() { return [1]; } };
const detail = { ...handlers(), open: false, contains(el) { return el === summary; }, querySelector() { return summary; } };
const panel = { ...handlers(), querySelector() { return summary; }, querySelectorAll() { return [summary]; } };
const outside = { inert: false, contains() { return false; } };
const header = { ...handlers(), dataset: {}, classList: classList(), offsetHeight: 92, contains(el) { return el === toggle || el === summary; }, getBoundingClientRect() { return { height:92 }; }, querySelector(s) { return s.includes('menu-toggle') ? toggle : s.includes('header-panel') ? panel : { textContent:s.includes('close-label') ? 'Close' : 'Menu' }; }, querySelectorAll(s) { return s === 'details' ? [detail] : s === 'a[href], button, summary, select' ? [toggle, summary] : []; } };
const body = { children:[header,outside], classList:classList() };
document.body=body; document.querySelector=s => s === '[data-header]' ? header : null;
let pendingFrame = null, frameId = 0;
const window = { ...handlers(), scrollY:0, requestAnimationFrame(fn) { assert.equal(pendingFrame, null); pendingFrame = fn; return ++frameId; } };
function flushScroll()
{
    const frame = pendingFrame;
    assert.ok(frame);
    pendingFrame = null;
    frame();
}
function scrollTo(y)
{
    window.scrollY = y;
    window.events.scroll();
    flushScroll();
}
const mobile = { matches:true, ...handlers() };
vm.runInNewContext(source, { document, window, matchMedia:()=>mobile });
assert.equal(document.documentElement.style['--header-height'], '92px');
toggle.events.click();
assert.equal(header.dataset.open,'true'); assert.equal(outside.inert,true); assert.equal(body.classList.contains('header-menu-open'),true); assert.equal(document.activeElement,summary);
let prevented = false;
document.events.keydown({ key: 'Tab', shiftKey: false, preventDefault() { prevented = true; } });
assert.equal(prevented, true); assert.equal(document.activeElement, toggle);
document.events.keydown({ key: 'Tab', shiftKey: true, preventDefault() {} });
assert.equal(document.activeElement, summary);
detail.open=true; toggle.events.click();
assert.equal(detail.open,false); assert.equal(outside.inert,false); assert.equal(body.classList.contains('header-menu-open'),false); assert.equal(document.activeElement,toggle);
document.activeElement=null;
window.scrollY=100; window.events.scroll();
window.scrollY=140; window.events.scroll();
assert.equal(header.dataset.hidden,'false');
flushScroll(); assert.equal(header.dataset.hidden,'true');
scrollTo(137); assert.equal(header.dataset.hidden,'true');
scrollTo(130); assert.equal(header.dataset.hidden,'true');
scrollTo(128); assert.equal(header.dataset.hidden,'false');
scrollTo(135); assert.equal(header.dataset.hidden,'false');
scrollTo(137); assert.equal(header.dataset.hidden,'false');
scrollTo(140); assert.equal(header.dataset.hidden,'true');
scrollTo(0); assert.equal(header.dataset.hidden,'false');
scrollTo(-10); assert.equal(header.dataset.hidden,'false');
scrollTo(50); assert.equal(header.dataset.hidden,'false');
scrollTo(100); assert.equal(header.dataset.hidden,'true');
header.events.focusin(); assert.equal(header.dataset.hidden,'false');
scrollTo(105); assert.equal(header.dataset.hidden,'false');
toggle.events.click(); detail.open=true;
document.events.keydown({ key:'Escape' }); assert.equal(detail.open,false); assert.equal(document.activeElement,summary);
document.events.keydown({ key:'Escape' }); assert.equal(header.dataset.open,'false'); assert.equal(document.activeElement,toggle);
toggle.events.click(); detail.open=true; mobile.matches=false; mobile.events.change(); assert.equal(header.dataset.open,'false'); assert.equal(detail.open,false); assert.equal(outside.inert,false);
detail.open = true;
const option = { closest(s) { return s === 'details' ? detail : null; } };
header.events.click({ target: { closest(s) { return s === '[data-appearance-option]' ? option : null; } } });
assert.equal(detail.open, false);
assert.equal(document.activeElement, summary);
detail.open = true;
document.events.click({ target: outside });
assert.equal(detail.open, false);
const css = await readFile('build/redesign/assets/header.css', 'utf8');
assert.match(css, /\.editorial-dropdown \.editorial-dropdown__art \{[^}]*align-self: center;[^}]*flex-direction: column;/);
assert.match(css, /\.editorial-dropdown__art img \{ display: block; width: 100%; height: auto; \}/);
assert.match(css, /\.editorial-dropdown__art span \{ width: 100%; background: var\(--editorial-cover\);/);
assert.match(css, /\.editorial-mobile-art \{ display: block; width: 100%; height: auto;/);
const headerTemplate = await readFile('build/pages/_includes/components/header.njk', 'utf8');
assert.equal((headerTemplate.match(/nav-(?:product|resources)\.webp" width="1672" height="941"/g) || []).length, 4);
assert.match(css, /transition: top \.28s ease;/);
assert.match(css, /\.editorial-header\[data-hidden="true"\] \{ top: calc\(0px - var\(--header-height, 76px\)\); \}/);
assert.doesNotMatch(css, /\.editorial-header\[data-hidden="true"\][^\n]*transform:/);
assert.match(css, /grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
assert.match(css, /@media \(max-width: 1120px\)/);
assert.match(css, /grid-template-columns: minmax\(max-content, 1fr\) minmax\(0, auto\) 44px/);
assert.match(source, /matchMedia\('\(max-width: 1120px\)'\)/);
assert.match(css, /\.editorial-header \.language-options a:hover,[^{}]*\{\s*background: transparent;\s*color: var\(--editorial-forest\);\s*text-decoration: underline;/);
assert.match(css, /\.editorial-header \.language-options a\[aria-current="page"\],[^{}]*\{\s*background: #DCEFE4;\s*color: var\(--editorial-forest\);\s*text-decoration: none;/);
// About starts Ivory and follows its closing chapter through the footer.
header.classList.add('editorial-header--about');
let visionTop = 500;
document.querySelector = s => s === '[data-header]' ? header : s === '.about-vision' ? { getBoundingClientRect: () => ({ top: visionTop }) } : null;
vm.runInNewContext(source, { document, window, matchMedia:()=>mobile });
assert.equal(header.classList.contains('editorial-header--cover'), false);
visionTop = 91; scrollTo(500);
assert.equal(header.classList.contains('editorial-header--cover'), true);
visionTop = -500; scrollTo(1000);
assert.equal(header.classList.contains('editorial-header--cover'), true);
visionTop = 93; scrollTo(499);
assert.equal(header.classList.contains('editorial-header--cover'), false);
visionTop = 50; window.events.resize();
assert.equal(header.classList.contains('editorial-header--cover'), true);
assert.match(css, /\.editorial-header--about:not\(\.editorial-header--cover\)\s*\{\s*background: var\(--editorial-ivory\);\s*color: var\(--editorial-forest\);/);
console.log('Header overlay, focus, scroll visibility, section tones and resize behavior passed');

// Homepage destinations use the section start, not the native header offset.
const sections = {};
for (const [id, y] of [['thread-footer', 700], ['workspace', 800], ['discover', 1800], ['practice', 2500], ['research-group', 3000]])
    sections[id] = { focus() { document.activeElement = this; }, getBoundingClientRect() { return { top: y - window.scrollY }; } };
const attention = { active: false, setAttribute() { this.active = true; }, removeAttribute() { this.active = false; } };
document.querySelector = s => s === '[data-header]' ? header : s === '.concept-product' ? sections.workspace : s === '.thread__footer' ? sections['thread-footer'] : s === '.concept-discover' ? sections.discover : s === '.concept-practice' ? sections.practice : s === '.concept-invitation' ? sections['research-group'] : s === '.editorial-footer' ? { getBoundingClientRect: () => ({ height: 240 }) } : s === '.concept-invitation .research-submit' ? attention : null;
document.getElementById = id => sections[id];
document.documentElement.scrollHeight = 4200;
window.innerHeight = 800;
const scrollCalls = [];
window.scrollTo = options => { scrollCalls.push(options); };
const location = { href: 'https://geneograph.test/ru/', origin: 'https://geneograph.test', pathname: '/ru/', search: '', hash: '' };
const history = { pushState(_state, _title, hash) { location.hash = hash; } };
const reduced = { matches: false };
header.classList.remove('editorial-header--about');
document.activeElement = null;
window.scrollY = 1500;
vm.runInNewContext(source, { document, window, matchMedia: s => s.includes('reduced-motion') ? reduced : mobile, location, history, URL });
function follow(hash, modifiers = {})
{
    const anchor = { href: location.href + hash, target: '', closest() { return null; }, hasAttribute() { return false; } };
    let prevented = false;
    document.events.click({ target: { closest() { return anchor; } }, button: 0, preventDefault() { prevented = true; }, ...modifiers });
    return prevented;
}
assert.equal(document.documentElement.style['--homepage-footer-height'], '240px');
// Resolve tones at the visible header's measured lower edge, regardless of
// scrolling direction or whether the header is momentarily hidden.
function assertTone(y, tone)
{
    scrollTo(y);
    assert.equal(header.dataset.homeTone, tone);
    assert.equal(header.classList.contains('editorial-header--cover'), tone !== 'neutral');
}
assert.equal(header.dataset.homeTone, 'neutral');
assertTone(0, 'cover');
assertTone(607, 'cover');
assertTone(608, 'neutral');
assertTone(800, 'neutral');
assertTone(1707, 'neutral');
assertTone(1708, 'blue');
assertTone(2407, 'blue');
assertTone(2408, 'burgundy');
assertTone(2907, 'burgundy');
assertTone(2908, 'cover');
assertTone(3950, 'cover');
assertTone(2907, 'burgundy');
assertTone(2407, 'blue');
assertTone(1707, 'neutral');
assertTone(607, 'cover');
header.offsetHeight = 64;
assertTone(1735, 'neutral');
assertTone(1736, 'blue');
header.offsetHeight = 92;
window.events.resize();
assert.equal(header.dataset.homeTone, 'blue');
window.scrollY = 2500;
window.events.load();
assert.equal(header.dataset.homeTone, 'burgundy');
assertTone(1500, 'neutral');
assert.match(css, /\.editorial-header\[data-home-tone="neutral"\] \{ background: var\(--gg-background\); \}/);
assert.match(css, /\.editorial-header\[data-home-tone="blue"\] \{ background: var\(--editorial-blue\); \}/);
assert.match(css, /\.editorial-header\[data-home-tone="burgundy"\] \{ background: var\(--editorial-burgundy\); \}/);
assert.equal(follow('#discover'), true);
assert.equal(scrollCalls.at(-1).top, 1800);
assert.equal(scrollCalls.at(-1).behavior, 'smooth');
assert.equal(header.dataset.hidden, 'true');
assert.equal(document.activeElement, sections.discover);
scrollTo(1700); scrollTo(1800);
assert.equal(header.dataset.hidden, 'true');
for (const hash of ['#workspace', '#build', '#organize', '#connect', '#geneograph'])
{
    scrollTo(1500);
    assert.equal(follow(hash), true);
    assert.equal(scrollCalls.at(-1).top, 800);
    scrollTo(1000); scrollTo(800);
    assert.equal(header.dataset.hidden, 'true');
}
assert.equal(follow('#research-group'), true);
assert.equal(scrollCalls.at(-1).top, 3000);
assert.equal(attention.active, false);
scrollTo(3000);
assert.equal(attention.active, true);
assert.equal(follow('#research-group'), true);
assert.equal(attention.active, true);
assert.equal(follow('#discover', { ctrlKey: true }), false);
assert.equal(scrollCalls.at(-1).top, 3000);
reduced.matches = true;
assert.equal(follow('#discover'), true);
assert.equal(scrollCalls.at(-1).behavior, 'instant');
assert.equal(attention.active, false);
scrollTo(1800);
scrollTo(1780);
assert.equal(header.dataset.hidden, 'false');
location.hash = '#organize';
window.events.hashchange();
assert.equal(scrollCalls.at(-1).top, 800);
assert.equal(scrollCalls.at(-1).behavior, 'instant');
// Reload or direct fragment entry corrects the position without focusing
// the section container, so no section-wide focus ring appears.
if (pendingFrame) flushScroll();
const focusedBeforeEntry = { id: 'previous' };
document.activeElement = focusedBeforeEntry;
location.hash = '#discover';
vm.runInNewContext(source, { document, window, matchMedia: s => s.includes('reduced-motion') ? reduced : mobile, location, history, URL });
window.events.load();
flushScroll();
assert.equal(scrollCalls.at(-1).top, 1800);
assert.equal(document.activeElement, focusedBeforeEntry);
const conceptCss = await readFile('build/redesign/assets/concept.css', 'utf8');
assert.match(conceptCss, /:is\(\.concept-product, \.concept-discover, \.concept-invitation\):focus \{ outline: none; \}/);
console.log('Homepage section navigation targets, repeated links, focus and reduced motion passed');

// Footer language select delegates to the existing localized links.
const footerLink = { lang: 'ru', clicked: false, click() { this.clicked = true; } };
const footerLinks = { hidden: false, querySelectorAll() { return [footerLink]; } };
const footerSelect = { ...handlers(), value: 'ru' };
const footerControl = { hidden: true, querySelector() { return footerSelect; } };
vm.runInNewContext(source, { document: { querySelector(s) { return s === '[data-footer-language-links]' ? footerLinks : s === '[data-footer-language-control]' ? footerControl : null; } } });
assert.equal(footerLinks.hidden, true);
assert.equal(footerControl.hidden, false);
footerSelect.events.change();
assert.equal(footerLink.clicked, true);
