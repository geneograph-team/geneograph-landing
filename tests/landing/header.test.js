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
