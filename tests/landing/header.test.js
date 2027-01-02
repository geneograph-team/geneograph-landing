import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Exercise the real header controller with a minimal event-capable DOM.
const source = await readFile('src/shared/header.js', 'utf8');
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
document.body=body; document.querySelector=s => s === '[data-header]' ? header : null; document.querySelectorAll=() => [];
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
document.events.click({ target: outside });
assert.equal(detail.open, false);
const css = await readFile('src/shared/header.css', 'utf8');
const headerTemplate = await readFile('src/templates/components/header.njk', 'utf8');
// The Product menu and the mobile strip each show their own artwork.
assert.equal((headerTemplate.match(/menu-product\.webp" width="1672" height="941"/g) || []).length, 1);
assert.match(headerTemplate, /class="editorial-mobile-art" src="\/assets\/images\/menu\/menu-mobile\.webp" width="1672" height="941"/);
assert.match(css, /\.editorial-header\[data-hidden="true"\] \{[^}]*top: calc\(0px - var\(--header-height/);
assert.doesNotMatch(css, /\.editorial-header\[data-hidden="true"\][^\n]*transform:/);
assert.match(css, /@media \(max-width: 1120px\)/);
assert.match(source, /matchMedia\('\(max-width: 1120px\)'\)/);
assert.match(css, /:is\(\.editorial-header, \.editorial-footer\) \.language-options a\[aria-current="page"\],[^{}]*\{[^}]*background:/);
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
for (const [id, y] of [['thread-footer', 700], ['workspace', 800], ['practice', 1800], ['discover', 2500], ['early-access', 3000]])
    sections[id] = { focus() { document.activeElement = this; }, getBoundingClientRect() { return { top: y - window.scrollY }; } };
const attention = { active: false, setAttribute() { this.active = true; }, removeAttribute() { this.active = false; } };
document.querySelector = s => s === '[data-header]' ? header : s === '.product' ? sections.workspace : s === '.thread__footer' ? sections['thread-footer'] : s === '.discover' ? sections.discover : s === '.perspective' ? sections.practice : s === '.invitation' ? sections['early-access'] : s === '.editorial-footer' ? { getBoundingClientRect: () => ({ height: 240 }) } : s === '.invitation .research-submit' ? attention : null;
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
assertTone(1708, 'burgundy');
assertTone(2407, 'burgundy');
assertTone(2408, 'blue');
assertTone(2907, 'blue');
assertTone(2908, 'cover');
assertTone(3950, 'cover');
assertTone(2907, 'blue');
assertTone(2407, 'burgundy');
assertTone(1707, 'neutral');
assertTone(607, 'cover');
header.offsetHeight = 64;
assertTone(1735, 'neutral');
assertTone(1736, 'burgundy');
header.offsetHeight = 92;
window.events.resize();
assert.equal(header.dataset.homeTone, 'burgundy');
window.scrollY = 2500;
window.events.load();
assert.equal(header.dataset.homeTone, 'blue');
assertTone(1500, 'neutral');
assert.match(css, /\.editorial-header\[data-home-tone="neutral"\] \{ background: var\(--gg-background\); \}/);
assert.match(css, /\.editorial-header\[data-home-tone="blue"\] \{ background: var\(--editorial-blue\); \}/);
assert.match(css, /\.editorial-header\[data-home-tone="burgundy"\] \{ background: var\(--editorial-burgundy\); \}/);
assert.equal(follow('#discover'), true);
assert.equal(scrollCalls.at(-1).top, 2500);
assert.equal(scrollCalls.at(-1).behavior, 'smooth');
assert.equal(header.dataset.hidden, 'true');
assert.equal(document.activeElement, sections.discover);
scrollTo(2400); scrollTo(2500);
assert.equal(header.dataset.hidden, 'true');
for (const hash of ['#workspace', '#build', '#organize', '#connect', '#geneograph'])
{
    scrollTo(1500);
    assert.equal(follow(hash), true);
    assert.equal(scrollCalls.at(-1).top, 800);
    scrollTo(1000); scrollTo(800);
    assert.equal(header.dataset.hidden, 'true');
}
assert.equal(follow('#early-access'), true);
assert.equal(scrollCalls.at(-1).top, 3000);
assert.equal(attention.active, false);
scrollTo(3000);
assert.equal(attention.active, true);
assert.equal(follow('#early-access'), true);
assert.equal(attention.active, true);
assert.equal(follow('#research-group'), true);
assert.equal(scrollCalls.at(-1).top, 3000);
assert.equal(follow('#discover', { ctrlKey: true }), false);
assert.equal(scrollCalls.at(-1).top, 3000);
reduced.matches = true;
assert.equal(follow('#discover'), true);
assert.equal(scrollCalls.at(-1).behavior, 'instant');
assert.equal(attention.active, false);
scrollTo(2500);
scrollTo(2480);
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
assert.equal(scrollCalls.at(-1).top, 2500);
assert.equal(document.activeElement, focusedBeforeEntry);
const homeCss = await readFile('src/pages/home/home.css', 'utf8');
assert.match(homeCss, /:is\(\.product, \.discover, \.invitation\):focus \{ outline: none; \}/);
console.log('Homepage section navigation targets, repeated links, focus and reduced motion passed');

// Footer language and appearance menus: one open at a time, closed by an
// outside click, Escape or choosing an appearance, with focus returned.
{
    const footerHandlers = () => ({ events: {}, addEventListener(name, fn) { (this.events[name] ||= []).push(fn); } });
    const fire = (target, name, event) => { for (const fn of target.events[name] || []) fn(event); };
    const footerDocument = { ...footerHandlers(), activeElement: null };
    const makeMenu = () =>
    {
        const menuSummary = { focus() { footerDocument.activeElement = this; } };
        const item = { ...footerHandlers(), open: false, querySelector() { return menuSummary; }, contains(el) { return el === menuSummary || el === item.option; } };
        item.summary = menuSummary;
        item.option = { closest(s) { return s === '[data-appearance-option]' ? this : null; } };
        return item;
    };
    const language = makeMenu(), appearance = makeMenu();
    footerDocument.querySelector = () => null;
    footerDocument.querySelectorAll = s => s === '.editorial-footer details' ? [language, appearance] : [];
    vm.runInNewContext(source, { document: footerDocument });
    language.open = true; fire(language, 'toggle');
    appearance.open = true; fire(appearance, 'toggle');
    assert.equal(language.open, false);
    fire(appearance, 'click', { target: appearance.option });
    assert.equal(appearance.open, false);
    assert.equal(footerDocument.activeElement, appearance.summary);
    language.open = true;
    fire(footerDocument, 'click', { target: { } });
    assert.equal(language.open, false);
    language.open = true;
    fire(footerDocument, 'keydown', { key: 'Escape' });
    assert.equal(language.open, false);
    assert.equal(footerDocument.activeElement, language.summary);
}
console.log('Footer language and appearance menus passed');

// Support card: 90 seconds on screen across pages, only at a pause; closing
// lasts for that tab and either action hides it for good.
{
    const supportSource = await readFile('src/shared/support.js', 'utf8');
    const memory = () => ({ values: {}, getItem(k) { return this.values[k] ?? null; }, setItem(k, v) { this.values[k] = v; } });
    let now = 1e12;
    let local = memory();
    function openPage(session, { storage = local } = {})
    {
        const events = {}, clicks = {}, state = { busy: false, sent: false, invitation: null };
        const element = { hidden: true, addEventListener(name, fn) { clicks[name] = fn; } };
        const page = {
            visibilityState: 'visible', activeElement: { matches: () => Boolean(state.typing) },
            querySelector(s)
            {
                if (s === '[data-support-card]') return element;
                if (s.includes('data-state="sent"')) return state.sent ? {} : null;
                if (s.includes('details[open]')) return state.busy ? {} : null;
                return s === '.invitation' ? state.invitation : null;
            }
        };
        let tick = null;
        vm.runInNewContext(supportSource, {
            document: page, sessionStorage: session, localStorage: storage, Date: { now: () => now },
            window: { innerHeight: 800, addEventListener(name, fn) { events[name] = fn; } },
            setInterval(fn) { tick = fn; return 1; }, clearInterval() { tick = null; }
        });
        // `moving` seconds have input every second; the rest are quiet.
        const run = (seconds, moving) => { for (let i = 0; i < seconds; i += 1) { now += 1000; if (moving) events.scroll(); tick?.(); } };
        return { state, card: element, page, run, press: part => clicks.click({ target: { closest: s => s === `[data-support-${part}]` ? {} : null } }), escape: () => clicks.keydown({ key: 'Escape' }) };
    }
    const tab = memory();
    let view = openPage(tab);
    view.run(40, true);
    view = openPage(tab);
    view.page.visibilityState = 'hidden'; view.run(60, true);
    view.page.visibilityState = 'visible'; view.run(45, true);
    view.run(3, false);
    assert.equal(view.card.hidden, true, 'Hidden-tab time does not count');
    view.run(10, true);
    assert.equal(view.card.hidden, true, 'The card waits for a pause');
    view.state.busy = true; view.run(5, false);
    view.state.busy = false; view.state.typing = true; view.run(2, false);
    assert.equal(view.card.hidden, true, 'Open menus, dialogs and typing hold it back');
    view.state.typing = false; view.run(1, false);
    assert.equal(view.card.hidden, false);
    view.state.invitation = { getBoundingClientRect: () => ({ top: 100, bottom: 700, height: 600 }) };
    view.run(1, false);
    assert.equal(view.card.hidden, true, 'It gives way to the early access form');
    view.state.invitation = null; view.run(1, false);
    assert.equal(view.card.hidden, false);
    view = openPage(tab); view.run(3, false);
    assert.equal(view.card.hidden, false, 'It returns on the next page until it is closed');

    const still = openPage(memory()); still.run(89, false);
    assert.equal(still.card.hidden, true);
    still.run(1, false);
    assert.equal(still.card.hidden, false, 'Time without input counts');

    const ready = (session = memory()) => { const next = openPage(session); next.run(95, true); next.run(4, false); return next; };
    for (const dismiss of [page => page.press('close'), page => page.escape()])
    {
        const session = memory();
        view = ready(session); assert.equal(view.card.hidden, false);
        dismiss(view); assert.equal(view.card.hidden, true);
        view.run(130, true); view.run(5, false);
        assert.equal(view.card.hidden, true, 'It stays closed');
        assert.equal(ready(session).card.hidden, true, 'Closing lasts for the tab session');
    }
    view = ready(); assert.equal(view.card.hidden, false, 'A new session shows the card again');
    view.press('action'); assert.equal(view.card.hidden, true);
    assert.equal(ready().card.hidden, true, 'Following an action is permanent');
    local = memory(); view = openPage(memory()); view.state.sent = true; view.run(1, false);
    assert.equal(ready().card.hidden, true, 'Joining early access counts too');
    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    view = openPage(blocked, { storage: blocked }); view.run(130, true); view.run(5, false);
    assert.equal(view.card.hidden, true, 'Blocked storage keeps the card hidden');
    view.press('action');
}
for (const language of ['', 'ru/', 'uk/'])
for (const [route, shown] of [['', true], ['about/', true], ['help/', true], ['getting-started/', true], ['contact/', false], ['legal/', false], ['family-tree-charts/', false], ['organize-genealogy-research/', false], ['ai-genealogy-software/', false]])
{
    const html = await readFile(`bin/${language}${route}index.html`, 'utf8');
    assert.equal(html.includes('data-support-card hidden'), shown, `${language}${route} support card`);
    assert.match(html, /class="editorial-support" href="https:\/\/ko-fi\.com\/geneograph"/);
    assert.equal((html.match(/data-support-action/g) || []).length, shown ? 2 : 0, 'Only the card links affect the card');
}
console.log('Support card timing, dismissal and pages passed');
