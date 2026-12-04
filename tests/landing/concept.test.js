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
// Distinct representative desktop and narrow pin arrangements.
const desktopPins = { anna:[190,190], record:[460,55], spouse:[760,85], note:[825,415], place:[575,365] };
const mobilePins = { anna:[115,260], record:[150,220], spouse:[185,260], note:[240,510], place:[120,510] };
let pins = desktopPins;
for (const name of ['spouse','note','place']) cards.push(button(name,'boardCard'));
for (const card of cards) card.querySelector = () => ({ getBoundingClientRect: () => ({left:pins[card.dataset.boardCard][0], top:pins[card.dataset.boardCard][1]}) });
const thread={children:[],setAttribute(){},replaceChildren(){this.children=[];},append(node){this.children.push(node);}};
const scene={clientWidth:400,clientHeight:300,getBoundingClientRect:()=>({left:0,top:0})};
const board={dataset:{},querySelectorAll:s=>s.includes('panel')?contexts:cards,querySelector:s=>s.includes('thread')?thread:scene};
const document={documentElement:{dataset:{}},createElementNS:(ns,tag)=>({tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v;},append(node){this.children.push(node);}}),querySelector:s=>s.includes('exhibition')?exhibition:s.includes('capture-dialog')?null:board};
const handlers={},window={addEventListener:(name,fn)=>{handlers[name]=fn;}},location={hash:'',href:'http://127.0.0.1:8787/ru/',origin:'http://127.0.0.1:8787',pathname:'/ru/',search:''};
document.addEventListener = (name, fn) => { handlers[name] = fn; };
vm.runInNewContext(source,{document,window,location,URL});
tabs[1].click(); assert.equal(tabs[1].attrs['aria-current'],'true'); assert.equal(tabs[0].attrs['aria-current'],undefined); assert.equal(exhibits[0].hidden,true); assert.equal(exhibits[1].hidden,false);
assert.equal(board.dataset.boardReady,'true');
assert.equal(cards[0].attrs['aria-pressed'],'true');
assert.equal(cards[1].attrs['aria-pressed'],'false');
assert.equal(contexts.find(panel=>panel.dataset.boardPanel==='anna').hidden,false);
assert.equal(contexts.filter(panel=>!panel.hidden).length,1);
assert.equal(thread.children.filter(node=>node.tag==='path').length,10); assert.equal(thread.children.filter(node=>node.tag==='circle').length,5);
const cord = thread.children.find(node=>node.attrs.class==='concept-board__cord');
assert.equal((cord.attrs.d.match(/Q/g)||[]).length,4);
assert.equal((cord.attrs.d.match(/M/g)||[]).length,1);
assert.equal(thread.children[0].children[0].attrs.id,'board-pin-face');
// Sample the actual quadratic cord and check for non-adjacent intersections.
// These representative coordinates test the routing logic, not rendered card layout.
function assertUncrossed()
{
    const path = thread.children.find(node=>node.attrs.class==='concept-board__cord').attrs.d;
    const values = path.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi).map(Number);
    const points = [[values[0],values[1]]];
    for (let i=2;i<values.length;i+=4)
    {
        const a = points.at(-1), c=[values[i],values[i+1]], b=[values[i+2],values[i+3]];
        for (let j=1;j<=20;j++)
        {
            const v=j/20,u=1-v;
            points.push([u*u*a[0]+2*u*v*c[0]+v*v*b[0],u*u*a[1]+2*u*v*c[1]+v*v*b[1]]);
        }
    }
    const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    for (let i=0;i<points.length-1;i++)
        for (let j=i+2;j<points.length-1;j++)
        {
            const a=points[i],b=points[i+1],c=points[j],d=points[j+1];
            assert.equal(turn(a,b,c)*turn(a,b,d)<0 && turn(c,d,a)*turn(c,d,b)<0,false);
        }
}
assertUncrossed();
pins=mobilePins;
handlers.resize();
assertUncrossed();
for (const card of cards)
{
    card.click();
    assert.equal(card.attrs['aria-pressed'],'true');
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
const zoom = { ...eventTarget(), attrs: {}, setAttribute(k,v) { this.attrs[k]=v; } };
const close = { ...eventTarget(), focused: false, focus() { this.focused = true; } };
const imageContainer = { children: [], replaceChildren(...items) { this.children = items; } };
const dialog = { ...eventTarget(), dataset: {}, open: false, querySelector(s) { return s.includes('image') ? imageContainer : s.includes('zoom') ? zoom : close; }, showModal() { this.open = true; }, close() { this.open = false; this.events.close(); } };
const link = { ...eventTarget(), href: '/prototype-family-tree-hero.png', querySelector() { return { alt: 'Sample tree', width: 2098, height: 1102 }; }, focus() { this.focused = true; } };
const bodyClasses = new Set();
const gallery = { dataset: {}, querySelectorAll(s) { return s === '[data-view-capture]' ? [link] : []; } };
const modalPage = { documentElement: { dataset: {} }, querySelector(s) { return s === '[data-exhibition]' ? gallery : s === '[data-capture-dialog]' ? dialog : null; }, createElement() { return {}; }, body: { classList: { add(v) { bodyClasses.add(v); }, remove(v) { bodyClasses.delete(v); } } } };
vm.runInNewContext(source, { document: modalPage, window: { addEventListener() {} }, location: { hash: '' } });
let intercepted = false;
link.events.click({ preventDefault() { intercepted = true; } });
assert.equal(intercepted, true);
assert.equal(dialog.open, true);
assert.equal(imageContainer.children[0].src, link.href);
assert.equal(imageContainer.children[0].alt, 'Sample tree');
assert.equal(close.focused, true);
assert.equal(bodyClasses.has('capture-viewer-open'), true);
zoom.events.click();
assert.equal(dialog.dataset.zoom, 'true');
assert.equal(zoom.attrs['aria-pressed'], 'true');
close.events.click();
assert.equal(dialog.open, false);
assert.equal(bodyClasses.has('capture-viewer-open'), false);
assert.equal(link.focused, true);
assert.equal(imageContainer.children.length, 0);

// Motion follows scroll and the live OS preference; no stored override is read.
const media={matches:false,addEventListener(name,fn){this.change=fn;}};
const styles=()=>({values:{},setProperty(key,value){this.values[key]=value;}});
let trackTop=700, bandHeight=420, sceneHeight=300, sceneOffset=60, runway=320;
const svgNode = () => ({ attrs: {}, setAttribute(name, value) { this.attrs[name] = value; } });
const trace = svgNode(), dot = svgNode(), trails = [svgNode(), svgNode(), svgNode()];
const route = { getTotalLength: () => 800, getPointAtLength: distance => ({ x: distance - 16, y: 185 }) };
const bandTop = () => Math.min(Math.max(trackTop, Math.min(0, view.innerHeight - bandHeight)), trackTop + runway);
const sceneMotion={
    getBoundingClientRect:()=>({top:bandTop()+sceneOffset,height:sceneHeight}),
    querySelector: selector => selector === '[data-thread-trace]' ? trace : selector === '[data-thread-dot]' ? dot : selector === '[data-thread-route]' ? route : null,
    querySelectorAll: selector => selector === '[data-thread-trail]' ? trails : []
};
const bandMotion={getBoundingClientRect:()=>({top:bandTop(),height:bandHeight})};
const trackMotion={getBoundingClientRect:()=>({top:trackTop,height:bandHeight+runway})};
const cover={style:styles()}, bridge={style:styles(),querySelector:selector=>selector==='.thread__scene'?sceneMotion:selector==='.thread__band'?bandMotion:selector==='.thread__track'?trackMotion:null};
const listeners={};
const page={documentElement:{dataset:{}},querySelector:selector=>selector==='.cover'?cover:selector==='.thread'?bridge:null};
const view={matchMedia:()=>media,innerHeight:800,scrollY:100,addEventListener:(name,fn)=>{listeners[name]=fn;},requestAnimationFrame:fn=>fn()};
vm.runInNewContext(source,{document:page,window:view});
assert.equal(cover.style.values['--cover-scroll'],'4.5px');
assert.equal(bridge.style.values['--thread-connection'], '0');
assert.equal(bridge.style.values['--thread-factor'], '1');
const progress=()=>Number(bridge.style.values['--thread-connection']);
const start=800-420;
const travel=800*.78;
// The artwork is fully visible before the band has entered completely.
trackTop=start+30; listeners.scroll(); assert.equal(progress(),0);
trackTop=start; listeners.scroll(); assert.equal(progress(),0);
trackTop=start-travel/2; listeners.scroll(); assert.ok(Math.abs(progress()-.5)<.000001);
assert.equal(bridge.style.values['--thread-factor'], '0');
assert.equal(trace.attrs.opacity, '1');
const headProgress = (.5 - .15) / .85;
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
// Progress must continue when the band is pinned at the viewport top.
trackTop=-100; listeners.scroll();
const heldProgress=progress();
assert.equal(bandTop(),0);
trackTop=-150; listeners.scroll();
assert.equal(bandTop(),0);
assert.ok(progress()>heldProgress);
assertConnected();
trackTop=start-travel; listeners.scroll(); assert.ok(Math.abs(progress()-1)<.000001);
assert.equal(trace.attrs.opacity, '0');
trackTop=700; listeners.scroll(); assert.equal(progress(),0);
assert.equal(trace.attrs.opacity, '0');
trackTop=start-travel*.075; listeners.scroll();
assert.ok(Math.abs(Number(bridge.style.values['--thread-factor'])-.5)<.000001);
assert.equal(trace.attrs.opacity, '0');
trackTop=start-travel*.175; listeners.scroll();
assert.ok(Number(trace.attrs.opacity)>0);
assert.ok(trails[0].attrs.d.startsWith('M-16 185'));
assertConnected();
trackTop=700; listeners.scroll();
media.matches=true;media.change();assert.equal(cover.style.values['--cover-scroll'],'0px');assert.equal(bridge.style.values['--thread-factor'],'0');
assert.equal(bridge.style.values['--thread-connection'],'1');
assert.equal(trace.attrs.opacity, '0');
media.matches=false;media.change();assert.equal(progress(),0);
// Stacked content taller than the viewport starts when the artwork is visible.
view.innerHeight=500; bandHeight=540; sceneHeight=200; sceneOffset=300; runway=200;
trackTop=1; listeners.resize(); assert.equal(progress(),0);
assert.equal(bridge.style.values['--thread-sticky-top'],'-40px');
trackTop=-195; listeners.scroll(); assert.ok(Math.abs(progress()-.5)<.000001);
assertConnected();
trackTop=-390; listeners.scroll(); assert.equal(progress(),1);
assert.ok(sceneMotion.getBoundingClientRect().top>=0);
const coverStyles = await readFile('build/redesign/assets/cover.css', 'utf8');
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
assert.match(coverStyles, /filter: saturate\(\.88\) brightness\(\.96\);/);
assert.match(coverStyles, /\.thread__scene::after \{[^}]*z-index: 3;[^}]*linear-gradient/);
assert.match(coverStyles, /\.thread__grid \{[^}]*min-height: 420px;[^}]*padding-block:/);
assert.match(coverStyles, /\.thread__trail \{[^}]*stroke: var\(--editorial-ivory\);[^}]*stroke-width: 2\.3;/);
assert.match(coverStyles, /\.thread__trail--head \{ opacity: \.65; \}/);
assert.match(coverStyles, /html\[data-concept-ready\] \.thread__track::after \{ content: ''; display: block; height: min\(40vh, 320px\); \}/);
assert.match(coverStyles, /html\[data-concept-ready\] \.thread__band \{ position: sticky; top: var\(--thread-sticky-top, 0px\); \}/);
assert.match(coverStyles, /\.thread__dot \{ fill: #FFF4DC;/);
assert.doesNotMatch(coverStyles, /thread__line-edge|stroke-dashoffset: calc/);
assert.match(coverStyles, /@media \(prefers-reduced-motion: reduce\) \{\s*\.thread__line \{ display: none; \}/);
assert.match(coverStyles, /@media \(prefers-reduced-motion: no-preference\)/);

const exhibitionStyles = await readFile('build/redesign/assets/concept.css', 'utf8');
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
