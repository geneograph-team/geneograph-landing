import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile('src/pages/home/home.js', 'utf8');
function button(name, field) { return { dataset:{ [field]:name }, attrs:{}, addEventListener(event, fn) { this.click=fn; }, setAttribute(key, value) { this.attrs[key]=value; }, removeAttribute(key) { delete this.attrs[key]; } }; }
const tabs=['build','organize'].map(name=>button(name,'exhibit'));
const exhibits=['build','organize'].map(name=>({id:name,dataset:{exhibitPanel:name},hidden:false,scrolls:[],scrollIntoView(options) { this.scrolls.push(options); }}));
const exhibition={dataset:{},querySelectorAll:s=>s.includes('panel')?exhibits:tabs};
const document={documentElement:{dataset:{}},querySelector:s=>s==='[data-exhibition]'?exhibition:null};
const handlers={},window={addEventListener:(name,fn)=>{handlers[name]=fn;},matchMedia:query=>({matches:query.includes('min-width')})},location={hash:'',href:'http://127.0.0.1:8787/ru/',origin:'http://127.0.0.1:8787',pathname:'/ru/',search:''};
document.addEventListener = (name, fn) => { handlers[name] = fn; };
let addressChanges = 0;
const history = { replaceState() { addressChanges++; }, pushState() { addressChanges++; } };
vm.runInNewContext(source,{document,window,location,URL,history});
tabs[1].click({ preventDefault() {} }); assert.equal(addressChanges, 0, 'Outcome tabs leave the address unchanged'); assert.equal(location.hash, '');
tabs[1].click(); assert.equal(tabs[1].attrs['aria-current'],'true'); assert.equal(tabs[0].attrs['aria-current'],undefined); assert.equal(exhibits[0].hidden,true); assert.equal(exhibits[1].hidden,false);
location.hash='#organize'; handlers.hashchange(); assert.equal(exhibits[1].hidden,false);
location.hash='#workspace'; handlers.hashchange(); assert.equal(exhibits[0].hidden,false); assert.equal(exhibits[1].hidden,true);
location.hash='#build'; handlers.hashchange(); assert.equal(tabs[0].attrs['aria-current'],'true');
// Header/footer fragment navigation selects the outcome; the shared
// header controller owns scrolling, including direct entry and history.
function activateFragment(href, modifiers = {})
{
    const anchor = { href, target: '', hasAttribute() { return false; } };
    handlers.click({ target: { closest() { return anchor; } }, button: 0, ...modifiers });
}
const previousScrolls = exhibits[1].scrolls.length;
activateFragment(location.href + '#organize');
assert.equal(exhibits[1].hidden,false);
location.hash='#organize'; handlers.hashchange();
assert.equal(exhibits[1].scrolls.length,previousScrolls);
activateFragment(location.href + '#workspace');
assert.equal(exhibits[0].hidden,false);
assert.equal(exhibits[1].hidden,true);
activateFragment(location.href + '#organize', {ctrlKey:true});
assert.equal(exhibits[1].hidden,true);
activateFragment('http://127.0.0.1:8787/#organize');
assert.equal(exhibits[1].hidden,true);
location.hash='#organize'; handlers.hashchange();
assert.equal(exhibits[1].hidden,false);
assert.equal(exhibits[1].scrolls.length,previousScrolls);
console.log('Exhibition selection passed');

// Native modal viewer enhancement leaves the underlying full-image href usable.
const eventTarget = () => ({ events: {}, addEventListener(name, fn) { this.events[name] = fn; } });
const close = { ...eventTarget(), focused: false, focus() { this.focused = true; } };
const imageContainer = { children: [], replaceChildren(...items) { this.children = items; } };
const caption = { textContent: '' };
const dialog = { ...eventTarget(), dataset: {}, open: false, querySelector(s) { return s.includes('image') ? imageContainer : s.includes('caption') ? caption : close; }, showModal() { this.open = true; }, close() { this.open = false; this.events.close(); } };
const link = { ...eventTarget(), href: '/assets/images/screenshots/build-tree-light.webp', querySelector() { return { alt: 'Sample tree', width: 2098, height: 1102 }; }, focus() { this.focused = true; } };
const bodyClasses = new Set();
const gallery = { dataset: {}, querySelectorAll() { return []; } };
const detail = { ...eventTarget(), href: '/assets/images/screenshots/build-person-light.webp', querySelector() { return { alt: 'Sample person', width: 900, height: 700 }; }, focus() { this.focused = true; } };
const modalPage = { querySelectorAll(s) { return s === '[data-view-capture]' ? [link, detail] : []; }, documentElement: { dataset: {} }, querySelector(s) { return s === '[data-exhibition]' ? gallery : s === '[data-capture-dialog]' ? dialog : null; }, createElement() { return {}; }, body: { classList: { add(v) { bodyClasses.add(v); }, remove(v) { bodyClasses.delete(v); } } } };
vm.runInNewContext(source, { document: modalPage, window: { addEventListener() {} }, location: { hash: '' } });
let intercepted = false;
link.events.click({ preventDefault() { intercepted = true; } });
assert.equal(intercepted, true);
assert.equal(dialog.open, true);
assert.equal(imageContainer.children[0].src, link.href);
assert.equal(imageContainer.children[0].alt, 'Sample tree');
assert.equal(caption.textContent, 'Sample tree');
dialog.events.click({ target: imageContainer.children[0] });
assert.equal(dialog.open, true, 'Clicking the image keeps the viewer open');
assert.equal(close.focused, true);
assert.equal(bodyClasses.has('capture-viewer-open'), true);
close.events.click();
assert.equal(dialog.open, false);
assert.equal(bodyClasses.has('capture-viewer-open'), false);
assert.equal(link.focused, true);
assert.equal(imageContainer.children.length, 0);
detail.events.click({ preventDefault() {} });
assert.equal(dialog.open, true);
assert.equal(imageContainer.children[0].src, detail.href);
assert.equal(imageContainer.children[0].alt, 'Sample person');
dialog.events.click({ target: dialog });
assert.equal(dialog.open, false, 'Clicking the dimmed page closes the viewer');
assert.equal(detail.focused, true);

// The photograph story: both ends of the thread, turning, and what Silver concludes.
class Node
{
    constructor(dataset = {}, parts = {}, attrs = {})
    {
        const names = this.names = new Set();
        Object.assign(this, { dataset, parts, attrs, events: {}, childNodes: [], hidden: false, textContent: '' });
        this.classList = {
            add(...items) { for (const item of items) names.add(item); },
            remove(...items) { for (const item of items) names.delete(item); },
            toggle(name, on) { if (on) names.add(name); else names.delete(name); },
            contains: name => names.has(name)
        };
    }
    querySelector(selector) { return [].concat(this.parts[selector] ?? [])[0] ?? null; }
    querySelectorAll(selector) { return [].concat(this.parts[selector] ?? []); }
    addEventListener(name, fn) { this.events[name] = fn; }
    getAttribute(name) { return this.attrs[name]; }
    setAttribute(name, value) { this.attrs[name] = value; }
    append(...nodes) { this.childNodes.push(...nodes); }
    prepend(...nodes) { this.childNodes.unshift(...nodes); }
    replaceChildren(...nodes) { this.childNodes = nodes; }
    matches() { return true; }
    focus() { this.focused = true; }
    showModal() { this.open = true; }
    close() { this.open = false; this.events.close(); }
}
const neighbours = { photo: ['record', 'note'], record: ['photo', 'place'], place: ['record', 'note'], note: ['place', 'photo'] };
const clues = Object.fromEntries(Object.entries(neighbours).map(([id, others]) =>
{
    const label = new Node({ type: id + ' type' }, {}, Object.fromEntries(others.map(other => ['data-reason-' + other, id + ' because of ' + other])));
    const title = new Node();
    title.textContent = id + ' name';
    return [id, Object.assign(new Node({ clue: id }, { strong: title, '[data-caption]': label }), { label, disabled: true })];
}));
const strandGroups = new Node(), storyTexts = new Node(), thumb = new Node({ clueThumb: 'note' }), listButton = new Node({ openClue: 'note' });
const room = new Node({}, Object.fromEntries(Object.entries(clues).map(([id, node]) => ['[data-clue="' + id + '"]', node])));
const clueTexts = ['photo', 'back', 'photoAgain', 'photoLikely', 'record', 'place', 'note'].map(id => new Node({ clueText: id }));
const voices = ['start', 'back', 'again', 'likely'].map(id => new Node({ voice: id }));
const turnLabels = { over: 'Turn', again: 'Turn back' };
const turnText = new Node(), turnIcon = new Node({ ...turnLabels }), turnButton = new Node({ ...turnLabels }, { '[data-turn-label]': turnText });
const nextName = new Node(), nextReason = new Node(), followButton = new Node({}, { '[data-follow-name]': nextName, '[data-follow-reason]': nextReason });
const clueClose = new Node(), clueMedia = new Node(), cluePanel = new Node();
const clueViewer = new Node({}, { '[data-clue-media]': clueMedia, '[data-clue-close]': clueClose, '[data-follow]': followButton, '[data-clue-panel]': cluePanel });
const story = new Node({}, {
    '[data-clue-viewer]': clueViewer, '[data-room]': room, '[data-thread-strands]': strandGroups, '[data-clue-texts]': storyTexts, '[data-clue-text]': clueTexts,
    '[data-voice]': voices, '[data-turn]': [turnIcon, turnButton], '[data-clue-thumb]': thumb, '[data-open-clue]': listButton, '.clue--photo': clues.photo
});
const storyBody = new Node();
const storyPage = { documentElement: { dataset: {} }, body: storyBody, querySelector: s => s === '[data-discover]' ? story : null, createElement: () => new Node(), createElementNS: () => new Node() };
vm.runInNewContext(source, { document: storyPage, window: { addEventListener() {} } });
const visible = (nodes, key) => nodes.filter(node => !node.hidden).map(node => node.dataset[key]).join();
assert.equal(story.dataset.discoverReady, 'true');
assert.equal(Object.values(clues).some(node => node.disabled), false);
assert.equal(cluePanel.childNodes[0], storyTexts, 'The viewer takes over the clue texts');
assert.equal(visible(voices, 'voice'), 'start');
for (const [id, others] of Object.entries(neighbours))
{
    clues[id].events.pointerenter({ pointerType: 'mouse' });
    assert.equal(strandGroups.childNodes.length, 2, 'Both stretches of the thread are shown');
    assert.equal(clues[id].classList.contains('is-active'), true);
    for (const [other, node] of Object.entries(clues))
    {
        assert.equal(node.classList.contains('is-linked'), others.includes(other));
        assert.equal(node.label.textContent, others.includes(other) ? other + ' because of ' + id : other + ' type');
    }
    clues[id].events.pointerleave();
    assert.equal(strandGroups.childNodes.length, 0);
}
clues.photo.events.pointerenter({ pointerType: 'touch' });
assert.equal(strandGroups.childNodes.length, 0, 'A tap opens the item without a stray thread');
clues.photo.events.focus();
assert.equal(strandGroups.childNodes.length, 2, 'Keyboard focus shows the thread too');
clues.photo.events.click();
assert.equal(clueViewer.open, true);
assert.equal(storyBody.classList.contains('capture-viewer-open'), true);
assert.equal(visible(clueTexts, 'clueText'), 'photo');
assert.equal(turnButton.hidden, false);
turnButton.events.click();
assert.equal(visible(clueTexts, 'clueText') + visible(voices, 'voice'), 'backback');
assert.equal(clues.photo.classList.contains('is-turned'), true);
assert.equal(clues.photo.classList.contains('is-seen'), false, 'The cats have no names before the back is read');
assert.equal(turnText.textContent + turnIcon.attrs['aria-label'], 'Turn backTurn back');
turnButton.events.click();
assert.equal(visible(clueTexts, 'clueText') + visible(voices, 'voice'), 'photoAgainagain');
assert.equal(clues.photo.classList.contains('is-seen'), true);
for (const id of ['record', 'place', 'note', 'photo'])
{
    assert.equal(nextName.textContent, id + ' name');
    followButton.events.click();
    assert.equal(visible(clueTexts, 'clueText'), id === 'photo' ? 'photoLikely' : id);
    assert.equal(clueViewer.attrs['aria-labelledby'], 'clue-' + visible(clueTexts, 'clueText'));
    assert.equal(turnButton.hidden, id !== 'photo');
}
assert.equal(visible(voices, 'voice'), 'likely');
clueViewer.events.click({ target: clueMedia });
assert.equal(clueViewer.open, true);
clueViewer.events.click({ target: clueViewer });
assert.equal(clueViewer.open, false);
assert.equal(storyBody.classList.contains('capture-viewer-open'), false);
listButton.events.click();
assert.equal(visible(clueTexts, 'clueText'), 'note');
const notePreview = clueMedia.childNodes[0];
clueViewer.close();
listButton.events.click();
assert.equal(clueMedia.childNodes[0], notePreview, 'Reopening keeps the preview and its loaded pictures');
console.log('Photograph story passed');

// Motion follows scroll and the live OS preference; no stored override is read.
const media={matches:false,addEventListener(name,fn){this.change=fn;}};
const styles=()=>({values:{},setProperty(key,value){this.values[key]=value;}});
let bandTop=700, bandHeight=420, sceneHeight=300, sceneOffset=60;
const svgNode = () => ({ attrs: {}, setAttribute(name, value) { this.attrs[name] = value; } });
const trace = svgNode(), dot = svgNode(), trails = [svgNode(), svgNode(), svgNode()];
const route = { getTotalLength: () => 800, getPointAtLength: distance => ({ x: distance - 16, y: 185 }) };
const sceneMotion={
    getBoundingClientRect:()=>({top:bandTop+sceneOffset,height:sceneHeight}),
    querySelector: selector => selector === '[data-thread-trace]' ? trace : selector === '[data-thread-dot]' ? dot : selector === '[data-thread-route]' ? route : null,
    querySelectorAll: selector => selector === '[data-thread-trail]' ? trails : []
};
const bandMotion={getBoundingClientRect:()=>({top:bandTop,height:bandHeight})};
const cover={style:styles()}, bridge={style:styles(),querySelector:selector=>selector==='.thread__scene'?sceneMotion:selector==='.thread__band'?bandMotion:null};
const listeners={};
const page={documentElement:{dataset:{}},querySelector:selector=>selector==='.cover'?cover:selector==='.thread'?bridge:null};
const view={matchMedia:()=>media,innerHeight:800,scrollY:100,addEventListener:(name,fn)=>{listeners[name]=fn;},requestAnimationFrame:fn=>fn()};
vm.runInNewContext(source,{document:page,window:view});
assert.equal(cover.style.values['--cover-scroll'],'4.5px');
assert.equal(bridge.style.values['--thread-connection'], '0');
assert.equal(bridge.style.values['--thread-factor'], '1');
const progress=()=>Number(bridge.style.values['--thread-connection']);
const start=800-420;
const travel=440;
// The artwork is fully visible before the band has entered completely.
bandTop=start+30; listeners.scroll(); assert.equal(progress(),0);
bandTop=start; listeners.scroll(); assert.equal(progress(),0);
bandTop=start-travel/2; listeners.scroll(); assert.ok(Math.abs(progress()-.5)<.000001);
assert.equal(bridge.style.values['--thread-factor'], '0');
assert.equal(trace.attrs.opacity, '1');
const headProgress = (.5 - .30) / .70;
assert.ok(Math.abs(Number(dot.attrs.cx) - (headProgress * 800 - 16)) < .000001);
function assertConnected()
{
    for (const trail of trails)
        assert.ok(trail.attrs.d.endsWith(' L' + dot.attrs.cx + ' ' + dot.attrs.cy));
}
assertConnected();
for (const [index, span] of [.14, .09, .04].entries())
{
    const first = Number(trails[index].attrs.d.slice(1).split(' ')[0]);
    assert.ok(Math.abs(first - ((headProgress-span)*800-16)) < .000001);
}
// Progress follows ordinary scrolling without a sticky interval.
bandTop=100; listeners.scroll();
const earlierProgress=progress();
bandTop=0; listeners.scroll();
assert.ok(progress()>earlierProgress);
assertConnected();
bandTop=start-travel; listeners.scroll(); assert.ok(Math.abs(progress()-1)<.000001);
assert.equal(trace.attrs.opacity, '0');
bandTop=700; listeners.scroll(); assert.equal(progress(),0);
assert.equal(trace.attrs.opacity, '0');
bandTop=start-travel*.15; listeners.scroll();
assert.ok(Math.abs(Number(bridge.style.values['--thread-factor'])-.5)<.000001);
assert.equal(trace.attrs.opacity, '0');
bandTop=start-travel*.30; listeners.scroll();
assert.ok(Math.abs(Number(bridge.style.values['--thread-factor']))<.000001);
assert.equal(trace.attrs.opacity, '0');
bandTop=start-travel*.325; listeners.scroll();
assert.ok(Number(trace.attrs.opacity)>0);
assert.ok(trails[0].attrs.d.startsWith('M-16 185'));
assertConnected();
bandTop=700; listeners.scroll();
media.matches=true;media.change();assert.equal(cover.style.values['--cover-scroll'],'0px');assert.equal(bridge.style.values['--thread-factor'],'0');
assert.equal(bridge.style.values['--thread-connection'],'1');
assert.equal(trace.attrs.opacity, '0');
media.matches=false;media.change();assert.equal(progress(),0);
// Stacked content taller than the viewport starts when the artwork is visible.
view.innerHeight=500; bandHeight=540; sceneHeight=200; sceneOffset=300;
bandTop=1; listeners.resize(); assert.equal(progress(),0);
bandTop=-150; listeners.scroll(); assert.ok(Math.abs(progress()-.5)<.000001);
assertConnected();
bandTop=-300; listeners.scroll(); assert.equal(progress(),1);
assert.ok(sceneMotion.getBoundingClientRect().top>=0);
const coverStyles = await readFile('src/pages/home/home.css', 'utf8');
assert.match(coverStyles, /calc\(-50% \+ var\(--cover-scroll, 0px\)\)/);
const coverTemplate = await readFile('src/templates/components/home/cover.njk', 'utf8');
assert.match(coverTemplate, /cover-art\.webp 2172w" sizes="[^"]+" width="2172" height="724"/);
assert.match(coverStyles, /html\[data-long-headlines\] \.cover h1\s*\{[^}]*overflow-wrap: normal;[^}]*word-break: normal;/);
assert.match(coverStyles, /@media \(prefers-reduced-motion: reduce\) \{\s*\.thread__line \{ display: none; \}/);
assert.match(coverStyles, /@media \(prefers-reduced-motion: no-preference\)/);

const exhibitionStyles = await readFile('src/pages/home/home.css', 'utf8');
assert.match(exhibitionStyles, /\.discover:not\(\[data-discover-ready\]\) \.discover__texts \{ display: grid;/);
assert.match(exhibitionStyles, /\.clue--photo:not\(\.is-seen\) \.clue__person:not\(\.clue__person--alice\), \.is-turned \.clue__person \{ visibility: hidden; \}/);
assert.match(exhibitionStyles, /\.discover__strand \{ animation: none; stroke-dashoffset: 0; \}/);
assert.match(exhibitionStyles, /html\[data-theme="dark"\] \.product \.story-action \{ background: var\(--ex-accent\); color: #14251C; \}/);
