import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile('build/redesign/assets/concept.js', 'utf8');
function button(name, field) { return { dataset:{ [field]:name }, attrs:{}, addEventListener(event, fn) { this.click=fn; }, setAttribute(key, value) { this.attrs[key]=value; }, removeAttribute(key) { delete this.attrs[key]; } }; }
const tabs=['build','organize'].map(name=>button(name,'exhibit'));
const exhibits=['build','organize'].map(name=>({id:name,dataset:{exhibitPanel:name},hidden:false,scrolls:[],scrollIntoView(options) { this.scrolls.push(options); }}));
const cards=['anna','record'].map(name=>button(name,'boardCard'));
const contexts=['anna','record','spouse','note','place'].map(name=>({dataset:{boardPanel:name},hidden:false}));
const exhibition={dataset:{},querySelectorAll:s=>s.includes('panel')?exhibits:tabs};
const centers = { anna:[190,190], record:[460,55], spouse:[760,85], note:[825,415], place:[575,365] };
for (const name of ['spouse','note','place']) cards.push(button(name,'boardCard'));
for (const card of cards) card.getBoundingClientRect = () => ({left:centers[card.dataset.boardCard][0]-10,top:centers[card.dataset.boardCard][1]-10,width:20,height:20});
const connections={children:[],setAttribute(){},replaceChildren(){this.children=[];},append(node){this.children.push(node);}};
const scene={clientWidth:1000,clientHeight:600,events:{},style:{values:{},setProperty(k,v){this.values[k]=v;}},getBoundingClientRect:()=>({left:0,top:0,width:1000,height:600}),addEventListener(name,fn){this.events[name]=fn;}};
const board={dataset:{},querySelectorAll:s=>s.includes('panel')?contexts:cards,querySelector:s=>s.includes('connections')?connections:scene};
const document={documentElement:{dataset:{}},createElementNS:(ns,tag)=>({tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v;},append(node){this.children.push(node);}}),querySelector:s=>s==='[data-exhibition]'?exhibition:s==='[data-board]'?board:null};
const handlers={},window={addEventListener:(name,fn)=>{handlers[name]=fn;},matchMedia:query=>({matches:query.includes('min-width')})},location={hash:'',href:'http://127.0.0.1:8787/ru/',origin:'http://127.0.0.1:8787',pathname:'/ru/',search:''};
document.addEventListener = (name, fn) => { handlers[name] = fn; };
vm.runInNewContext(source,{document,window,location,URL});
tabs[1].click(); assert.equal(tabs[1].attrs['aria-current'],'true'); assert.equal(tabs[0].attrs['aria-current'],undefined); assert.equal(exhibits[0].hidden,true); assert.equal(exhibits[1].hidden,false);
assert.equal(board.dataset.boardReady,'true');
assert.equal(cards[0].attrs['aria-pressed'],'true');
assert.equal(cards[0].attrs['data-inspected'],'true');
assert.equal(cards[1].attrs['data-related'],'true');
assert.equal(cards[2].attrs['data-related'],'false');
assert.equal(contexts.find(panel=>panel.dataset.boardPanel==='anna').hidden,false);
assert.equal(contexts.filter(panel=>!panel.hidden).length,1);
assert.equal(connections.children.length,0);
cards[1].click();
assert.equal(connections.children.length,4);
assert.equal(connections.children.filter(node=>node.attrs.class.includes('tentative')).length,1);
assert.equal(connections.children.every(node=>node.tag==='path'),true);
assert.equal(connections.children.every(node=>node.attrs.d.startsWith('M460 55 Q')),true);
assert.equal(cards[0].attrs['data-inspected'],'true');
handlers.resize();
assert.equal(connections.children.length,0);
scene.events.pointermove({pointerType:'mouse',clientX:1000,clientY:600});
assert.equal(scene.style.values['--scene-x'],'2px');
assert.equal(scene.style.values['--scene-y'],'2px');
scene.events.pointerleave();
assert.equal(scene.style.values['--scene-x'],'0px');
for (const card of cards)
{
    card.click();
    assert.equal(card.attrs['aria-pressed'],'true');
    assert.equal(card.attrs['data-inspected'],'true');
    assert.equal(card.disabled,false);
    assert.equal(cards.filter(item=>item.attrs['aria-pressed']==='true').length,1);
    assert.equal(contexts.filter(panel=>!panel.hidden).length,1);
    assert.equal(contexts.find(panel=>panel.dataset.boardPanel===card.dataset.boardCard).hidden,false);
}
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
console.log('Exhibition and fictional discovery selection passed');

// Native modal viewer enhancement leaves the underlying full-image href usable.
const eventTarget = () => ({ events: {}, addEventListener(name, fn) { this.events[name] = fn; } });
const close = { ...eventTarget(), focused: false, focus() { this.focused = true; } };
const imageContainer = { children: [], replaceChildren(...items) { this.children = items; } };
const dialog = { ...eventTarget(), dataset: {}, open: false, querySelector(s) { return s.includes('image') ? imageContainer : close; }, showModal() { this.open = true; }, close() { this.open = false; this.events.close(); } };
const link = { ...eventTarget(), href: '/redesign/build-tree-light.webp', querySelector() { return { alt: 'Sample tree', width: 2098, height: 1102 }; }, focus() { this.focused = true; } };
const bodyClasses = new Set();
const gallery = { dataset: {}, querySelectorAll() { return []; } };
const evidence = { ...eventTarget(), href: '/redesign/marriage-record-1908.webp', dataset: { captureAlt: 'Marriage entry' }, querySelector() { return null; }, focus() { this.focused = true; } };
const modalPage = { querySelectorAll(s) { return s === '[data-view-capture]' ? [link, evidence] : []; }, documentElement: { dataset: {} }, querySelector(s) { return s === '[data-exhibition]' ? gallery : s === '[data-capture-dialog]' ? dialog : null; }, createElement() { return {}; }, body: { classList: { add(v) { bodyClasses.add(v); }, remove(v) { bodyClasses.delete(v); } } } };
vm.runInNewContext(source, { document: modalPage, window: { addEventListener() {} }, location: { hash: '' } });
let intercepted = false;
link.events.click({ preventDefault() { intercepted = true; } });
assert.equal(intercepted, true);
assert.equal(dialog.open, true);
assert.equal(imageContainer.children[0].src, link.href);
assert.equal(imageContainer.children[0].alt, 'Sample tree');
assert.equal(close.focused, true);
assert.equal(bodyClasses.has('capture-viewer-open'), true);
close.events.click();
assert.equal(dialog.open, false);
assert.equal(bodyClasses.has('capture-viewer-open'), false);
assert.equal(link.focused, true);
assert.equal(imageContainer.children.length, 0);
evidence.events.click({ preventDefault() {} });
assert.equal(dialog.open, true);
assert.equal(imageContainer.children[0].src, evidence.href);
assert.equal(imageContainer.children[0].alt, 'Marriage entry');
close.events.click();
assert.equal(evidence.focused, true);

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
const coverStyles = await readFile('build/redesign/assets/cover.css', 'utf8');
assert.match(coverStyles, /\.cover__art \{[^}]*container-type: size;[^}]*--cover-art-anchor: 72%;/);
assert.match(coverStyles, /\.cover__art img \{[^}]*width: max\(94%, 282cqh\);[^}]*max-width: none;[^}]*height: auto;[^}]*mask-composite: intersect;/);
assert.doesNotMatch(coverStyles, /\.cover__art img \{[^}]*object-fit: cover|\.cover__art img \{[^}]*scale\(1\.055\)/);
assert.match(coverStyles, /calc\(-50% \+ var\(--cover-scroll, 0px\)\)/);
assert.match(coverStyles, /\.cover__art \{ --cover-art-anchor: 69%; \}/);
const coverTemplate = await readFile('build/pages/_includes/components/cover.njk', 'utf8');
assert.match(coverTemplate, /cover-concept\.webp" width="2172" height="724"/);
assert.match(coverStyles, /--cover-serif: Georgia, serif/);
assert.match(coverStyles, /html:lang\(ru\) \.cover__copy\s*\{\s*width: 73%;\s*max-width: 920px;/);
assert.match(coverStyles, /html:lang\(ru\) \.cover h1\s*\{[^}]*overflow-wrap: normal;[^}]*word-break: normal;/);
assert.match(coverStyles, /html:lang\(ru\) \.cover h1 \{ font-size: clamp\(29px, 8\.8vw, 51px\); \}/);
assert.match(coverStyles, /aspect-ratio: 1981 \/ 793;/);
assert.match(coverStyles, /background-image: url\('thread-concept\.webp'\);/);
assert.match(coverStyles, /background-size: 100% 100%;/);
assert.match(coverStyles, /\.thread__fragment--document \{[^}]*clip-path: polygon\(0 0, 38\.15% 0, 28\.15% 100%, 0 100%\);/);
assert.match(coverStyles, /\.thread__fragment--portrait \{[^}]*clip-path: polygon\(38% 0, 72\.15% 0, 62\.15% 100%, 28% 100%\);/);
assert.match(coverStyles, /\.thread__fragment--place \{[^}]*clip-path: polygon\(72% 0, 100% 0, 100% 100%, 62% 100%\);/);
assert.match(coverStyles, /\.thread__fragment--document \{[^}]*--thread-shift: calc\(-1 \* min\(50px, 8vw\)\);/);
assert.match(coverStyles, /\.thread__fragment--place \{[^}]*--thread-shift: min\(50px, 8vw\);/);
assert.match(coverStyles, /filter: saturate\(\.88\) brightness\(\.96\);/);
assert.match(coverStyles, /\.thread__scene::after \{[^}]*z-index: 3;[^}]*linear-gradient/);
assert.match(coverStyles, /\.thread__grid \{[^}]*min-height: 420px;[^}]*padding-block:/);
assert.match(coverStyles, /\.thread__trail \{[^}]*stroke: var\(--editorial-ivory\);[^}]*stroke-width: 2\.3;/);
assert.match(coverStyles, /\.thread__trail--head \{ opacity: \.65; \}/);
assert.doesNotMatch(coverStyles, /thread__track|thread-sticky-top|\.thread__band\s*\{[^}]*position: sticky/);
assert.match(coverStyles, /\.thread__dot \{ fill: #FFF4DC;/);
assert.doesNotMatch(coverStyles, /thread__line-edge|stroke-dashoffset: calc/);
assert.match(coverStyles, /@media \(prefers-reduced-motion: reduce\) \{\s*\.thread__line \{ display: none; \}/);
assert.match(coverStyles, /@media \(prefers-reduced-motion: no-preference\)/);

const exhibitionStyles = await readFile('build/redesign/assets/concept.css', 'utf8');
assert.match(exhibitionStyles, /\.concept-board__cards\s*\{[^}]*aspect-ratio: 1672 \/ 941/);
assert.match(exhibitionStyles, /\.concept-board__foreground \{ z-index: 4; \}/);
assert.match(exhibitionStyles, /\.concept-board\s*\{[^}]*background: var\(--editorial-blue\);/);
const discoveryMask = exhibitionStyles.match(/\.concept-board__back, \.concept-board__foreground, \.concept-board__cards::before\s*\{([^}]+)\}/)?.[1];
assert.ok(discoveryMask);
assert.match(discoveryMask, /linear-gradient\(90deg, transparent 0%, #00000014 2%, #00000073 5%, #000 12%,\s*#000 88%, #00000073 94%, #00000014 98%, transparent 100%\)/);
assert.match(discoveryMask, /linear-gradient\(180deg, transparent 0%, #00000014 2%, #00000059 5%, #000000D9 10%, #000 14%,\s*#000 84%, #000000A6 91%, #0000001F 97%, transparent 100%\)/);
assert.match(discoveryMask, /mask-composite: intersect;/);
assert.match(exhibitionStyles, /linear-gradient\(90deg, #101E29E6, #101E29B8 18%, transparent 34%\),\s*linear-gradient\(180deg, #101E2966, transparent 18%\)/);
assert.doesNotMatch(exhibitionStyles, /\.concept-board__inspect\s*\{[^}]*mask-image:|\.concept-board__cards\s*\{[^}]*mask-image:/);
assert.match(exhibitionStyles, /\.concept-board__card--place \{ z-index: 5; \}/);
assert.match(exhibitionStyles, /\.concept-board__card:has\(\.concept-board__inspect\[aria-pressed="true"\]\),\s*\.concept-board__card:focus-within \{ z-index: 6; \}/);
assert.match(exhibitionStyles, /\.concept-board__inspect\[aria-pressed="true"\]::after \{[^}]*z-index: 1; pointer-events: none;/);
assert.match(exhibitionStyles, /\.concept-board__note-content \{[^}]*transform: skew\(-2deg, -2\.5deg\);/);
assert.match(exhibitionStyles, /aspect-ratio: 1100 \/ 737; padding: 12% 11% 11%;/);
assert.match(exhibitionStyles, /\.concept-board__inspect:not\(:disabled\):not\(\[aria-pressed="true"\]\):hover/);
assert.match(exhibitionStyles, /url\('research-note-card\.webp'\)/);
assert.match(exhibitionStyles, /@keyframes discovery-connection/);
assert.match(exhibitionStyles, /\.concept-board__connection--tentative \{ stroke-dasharray: 4 7; \}/);
assert.doesNotMatch(exhibitionStyles, /concept-board__cord|concept-board__anchor|concept-board__thread/);
assert.match(exhibitionStyles, /html\[data-theme="dark"\] \.concept-product \.story-action \{ background: var\(--ex-accent\); color: #14251C; \}/);
assert.match(exhibitionStyles, /\.story-action \{[^}]*gap: 10px;[^}]*background: var\(--ex-base\); color: #FFFFFF; padding: 12px 14px; border-radius: 4px;/);
assert.doesNotMatch(exhibitionStyles, /\.exhibition-note\s*\{/);

assert.match(exhibitionStyles, /\.concept-practice\s*\{\s*background: var\(--editorial-burgundy\);\s*color: var\(--editorial-ivory\);/);
assert.match(exhibitionStyles, /grid-template-columns: minmax\(0, 1\.22fr\) minmax\(0, \.82fr\)/);
assert.match(exhibitionStyles, /aspect-ratio: 1\.55;\s*object-fit: cover;\s*object-position: 49% 52%;/);
assert.match(exhibitionStyles, /@media \(max-width: 700px\)\s*\{\s*\.concept-practice__inner \{ grid-template-columns: 1fr;/);

assert.match(exhibitionStyles, /\.concept-invitation\s*\{[^}]*font: 16px\/1\.6 system-ui/);
assert.match(exhibitionStyles, /\.concept-invitation__expectations p \{ font-size: 14px; line-height: 1\.65;/);
assert.match(exhibitionStyles, /\.concept-invitation \.research-form \.research-privacy \{[^}]*font-size: 14px;/);
assert.match(exhibitionStyles, /\.concept-invitation \.research-form-row \{ grid-template-columns: minmax\(0, 1fr\);/);
assert.match(exhibitionStyles, /\.concept-invitation::after \{[^}]*border-top:/);
