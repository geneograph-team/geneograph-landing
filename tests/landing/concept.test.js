import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile('build/redesign/assets/concept.js', 'utf8');
function button(name, field) { return { dataset:{ [field]:name }, attrs:{}, addEventListener(event, fn) { this.click=fn; }, setAttribute(key, value) { this.attrs[key]=value; }, removeAttribute(key) { delete this.attrs[key]; } }; }
const tabs=['build','organize'].map(name=>button(name,'exhibit'));
const exhibits=['build','organize'].map(name=>({id:name,dataset:{exhibitPanel:name},hidden:false}));
const cards=['anna','record'].map(name=>button(name,'boardCard'));
const contexts=['anna','record','spouse','note','place'].map(name=>({dataset:{boardPanel:name},hidden:false}));
const exhibition={dataset:{},querySelectorAll:s=>s.includes('panel')?exhibits:tabs};
for (const [index, card] of cards.entries()) card.querySelector = () => ({ getBoundingClientRect: () => ({left:index * 50, top:index * 40}) });
// Five anchors match the real board contract.
for (const name of ['spouse','note','place']) { const card = button(name,'boardCard'); card.querySelector = () => ({getBoundingClientRect:()=>({left:120,top:80})}); cards.push(card); }
const thread={children:[],setAttribute(){},replaceChildren(){this.children=[];},append(node){this.children.push(node);}};
const scene={clientWidth:400,clientHeight:300,getBoundingClientRect:()=>({left:0,top:0})};
const board={dataset:{},querySelectorAll:s=>s.includes('panel')?contexts:cards,querySelector:s=>s.includes('thread')?thread:scene};
const document={documentElement:{dataset:{}},createElementNS:(ns,tag)=>({tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v;},append(node){this.children.push(node);}}),querySelector:s=>s.includes('exhibition')?exhibition:s.includes('capture-dialog')?null:board};
const handlers={},window={addEventListener:(name,fn)=>{handlers[name]=fn;}},location={hash:''};
vm.runInNewContext(source,{document,window,location});
tabs[1].click(); assert.equal(tabs[1].attrs['aria-current'],'true'); assert.equal(tabs[0].attrs['aria-current'],undefined); assert.equal(exhibits[0].hidden,true); assert.equal(exhibits[1].hidden,false);
assert.equal(board.dataset.boardReady,'true');
assert.equal(cards[1].attrs['aria-pressed'],'true');
assert.equal(contexts.filter(panel=>!panel.hidden).length,1);
assert.equal(thread.children.filter(node=>node.tag==='path').length,10); assert.equal(thread.children.filter(node=>node.tag==='circle').length,5);
const cord = thread.children.find(node=>node.attrs.class==='concept-board__cord');
assert.equal((cord.attrs.d.match(/Q/g)||[]).length,4);
assert.equal((cord.attrs.d.match(/M/g)||[]).length,1);
assert.equal(thread.children[0].children[0].attrs.id,'board-pin-face');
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
const cover={style:styles()}, bridge={style:styles(),getBoundingClientRect:()=>({top:500})};
const listeners={};
const page={documentElement:{dataset:{}},querySelector:selector=>selector==='.cover'?cover:selector==='.thread'?bridge:null};
const view={matchMedia:()=>media,innerHeight:800,scrollY:100,addEventListener:(name,fn)=>{listeners[name]=fn;},requestAnimationFrame:fn=>fn()};
vm.runInNewContext(source,{document:page,window:view});
assert.equal(cover.style.values['--cover-scroll'],'4.5px');
assert.equal(bridge.style.values['--thread-connection'], String(250 / 460));
assert.equal(bridge.style.values['--thread-factor'], String(1 - 250 / 460));
media.matches=true;media.change();assert.equal(cover.style.values['--cover-scroll'],'0px');assert.equal(bridge.style.values['--thread-factor'],'0');
assert.equal(bridge.style.values['--thread-connection'],'1');
media.matches=false;media.change();assert.equal(bridge.style.values['--thread-connection'], String(250 / 460));
const coverStyles = await readFile('build/redesign/assets/cover.css', 'utf8');
assert.match(coverStyles, /--cover-serif: Georgia, serif/);
assert.match(coverStyles, /html:lang\(ru\) \.cover__copy\s*\{\s*width: 73%;\s*max-width: 920px;/);
assert.match(coverStyles, /html:lang\(ru\) \.cover h1\s*\{[^}]*overflow-wrap: normal;[^}]*word-break: normal;/);
assert.match(coverStyles, /html:lang\(ru\) \.cover h1 \{ font-size: clamp\(29px, 8\.8vw, 51px\); \}/);
assert.match(coverStyles, /stroke-dashoffset: calc\(1 - var\(--thread-connection\)\)/);
assert.match(coverStyles, /@media \(prefers-reduced-motion: no-preference\)/);

const exhibitionStyles = await readFile('build/redesign/assets/concept.css', 'utf8');
assert.match(exhibitionStyles, /html\[data-theme="dark"\] \.concept-product \.story-action \{ background: var\(--ex-accent\); color: #14251C; \}/);
assert.match(exhibitionStyles, /\.story-action \{[^}]*gap: 10px;[^}]*background: var\(--ex-base\); color: #FFFFFF; padding: 12px 14px; border-radius: 4px;/);
assert.doesNotMatch(exhibitionStyles, /\.exhibition-note\s*\{/);
