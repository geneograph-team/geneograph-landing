import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

execFileSync(process.execPath, ['scripts/sync-palette.js', '--verify']);
const snapshotDir = 'build/palette-source/';
const jsonBytes = await readFile(snapshotDir + 'geneograph-v3.json');
const cssBytes = await readFile(snapshotDir + 'geneograph-v3.css');
const digest = value => createHash('sha256').update(value).digest('hex');
assert.equal(digest(jsonBytes), '248f86c455d68d9c03423891c1e81e2d74002652135ee5857798a733c27adede');
assert.equal(digest(cssBytes), '9290955c81c932c6436a8f5e80037a3ea28bfa3fc8fb0e2d5a1f66c704651fde');
const palette = JSON.parse(jsonBytes);
assert.equal(palette.metadata.version, '3.3.0');
const prototypeCss = cssBytes.toString('utf8');
const paletteCss = await readFile('src/core/palette.css', 'utf8');
const kebab = name => name.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
for (const theme of ['light', 'dark'])
{
    const start = prototypeCss.indexOf('[data-theme="' + theme + '"] {');
    assert.ok(start >= 0);
    const block = prototypeCss.slice(start, prototypeCss.indexOf('\n}', start));
    const generatedStart = paletteCss.indexOf(theme === 'light' ? ':root, [data-theme="light"] {' : '[data-theme="dark"] {');
    assert.ok(generatedStart >= 0);
    const generatedBlock = paletteCss.slice(generatedStart, paletteCss.indexOf('\n}', generatedStart));
    for (const [name, value] of Object.entries(palette.foundations[theme]))
    {
        const expression = new RegExp('--gg-' + kebab(name) + ':\\s*' + value + '\\b', 'i');
        assert.match(block, expression, theme + ' source CSS ' + name);
        assert.match(generatedBlock, expression, theme + ' generated CSS ' + name);
    }
    for (const [family, entry] of Object.entries(palette.accentFamilies))
        for (const [role, value] of Object.entries(entry[theme]))
        {
            const expression = new RegExp('--gg-accent-' + family + '-' + kebab(role) + ':\\s*' + value + '\\b', 'i');
            assert.match(block, expression, theme + ' source accent ' + family + '.' + role);
            assert.match(generatedBlock, expression, theme + ' generated accent ' + family + '.' + role);
        }
    for (const [status, entry] of Object.entries(palette.statuses))
        for (const [role, value] of Object.entries(entry[theme]))
        {
            const expression = new RegExp('--gg-status-' + kebab(status) + '-' + kebab(role) + ':\\s*' + value + '\\b', 'i');
            assert.match(block, expression, theme + ' source status ' + status + '.' + role);
            assert.match(generatedBlock, expression, theme + ' generated status ' + status + '.' + role);
        }
}
function luminance(hex)
{
    const channels = hex.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16) / 255)
        .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}
function contrast(a, b)
{
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
for (const theme of ['light', 'dark'])
{
    const p = palette.foundations[theme];
    for (const [a, b] of [[p.text,p.background],[p.textSecondary,p.panel],[p.onPrimary,p.primary],[p.primary,p.panel]])
        assert.ok(contrast(a,b) >= 4.5, theme + ' contrast ' + a + '/' + b);
    for (const [a, b] of [[p.outline,p.field],[p.outline,p.panel],[p.selectedBorder,p.selected]])
        assert.ok(contrast(a,b) >= 3, theme + ' control contrast ' + a + '/' + b);
}
for (const theme of ['light', 'dark'])
    for (const [name, entry] of Object.entries({ ...palette.accentFamilies, ...palette.statuses }))
        for (const [foreground, background] of [['onAccent', 'accent'], ['onContainer', 'container']])
            assert.ok(contrast(entry[theme][foreground], entry[theme][background]) >= 4.5, theme + ' ' + name + ' ' + foreground);
for (const [a,b] of [['#153D29','#F3E9D7'],['#143B2E','#F3E9D7'],['#B94D32','#FFFFFF'],['#703545','#F3E9D7'],['#334E76','#F3E9D7'],['#BDA88A','#153D29']])
    assert.ok(contrast(a,b) >= 4.5, 'Editorial contrast ' + a + '/' + b);

const source=await readFile('src/core/appearance.js','utf8');
function scenario(initial={}, dark=false, reduced=false, unavailable=false)
{
    const values=new Map(Object.entries(initial)), listeners={}, storage={getItem:k=>{if(unavailable)throw Error('blocked');return values.get(k)||null;},setItem:(k,v)=>{if(unavailable)throw Error('blocked');values.set(k,v);}};
    const queries={ dark:{matches:dark,addEventListener:(name,fn)=>{listeners.dark=fn;}}, motion:{matches:reduced,addEventListener:(name,fn)=>{listeners.motion=fn;}} };
    const controls={appearance:{value:'',addEventListener:(name,fn)=>{listeners.appearance=fn;}},footer:{value:'',addEventListener:(name,fn)=>{listeners.footer=fn;}},motion:{value:'',addEventListener:(name,fn)=>{listeners.controlMotion=fn;}}};
    const options = ['system', 'light', 'dark'].map(mode => ({ dataset: { appearanceOption: mode }, attrs: {}, setAttribute(k,v) { this.attrs[k]=v; }, addEventListener(name,fn) { listeners['option-'+mode]=fn; } }));
    const meta={content:''}, root={dataset:{}}, document={documentElement:root,querySelectorAll:s=>s.includes('theme-color')?[meta]:s.includes('appearance-option')?options:s.includes('appearance-control')?[controls.appearance,controls.footer]:[controls.motion],addEventListener:(name,fn)=>{listeners.ready=fn;}};
    vm.runInNewContext(source,{document,localStorage:storage,matchMedia:q=>q.includes('color-scheme')?queries.dark:queries.motion});
    listeners.ready();
    return {root,meta,controls,queries,listeners,values,options};
}
const system=scenario({},false,false);
assert.equal(system.root.dataset.theme,'light');
assert.equal(system.root.dataset.appearance,'system');
assert.equal(system.options[0].attrs['aria-pressed'],'true');
system.listeners['option-dark']();assert.equal(system.root.dataset.appearance,'dark');
assert.equal(system.controls.footer.value,'dark');
assert.equal(system.options[2].attrs['aria-pressed'],'true');
system.listeners['option-system']();assert.equal(system.options[0].attrs['aria-pressed'],'true');
assert.equal(system.meta.content,'#F2F3F4');
system.queries.dark.matches=true;system.listeners.dark();assert.equal(system.root.dataset.theme,'dark');
assert.equal(system.root.dataset.appearance,'system');
assert.equal(system.meta.content,'#0D1112');
system.controls.appearance.value='light';system.listeners.appearance();assert.equal(system.root.dataset.theme,'light');
assert.equal(system.meta.content,'#F2F3F4');
assert.equal(system.values.get('geneograph-landing-appearance'),'light');
assert.equal(system.controls.footer.value,'light');
assert.equal(system.root.dataset.appearance,'light');
system.controls.footer.value='dark';system.listeners.footer();assert.equal(system.controls.appearance.value,'dark');
assert.equal(system.root.dataset.appearance,'dark');
assert.equal(scenario({'geneograph-landing-appearance':'dark'},false).root.dataset.appearance,'dark');
system.controls.appearance.value='light';system.listeners.appearance();
system.queries.dark.matches=false;system.listeners.dark();assert.equal(system.root.dataset.theme,'light');
assert.equal(system.meta.content,'#F2F3F4');
assert.equal(scenario({'geneograph-landing-motion':'reduce'}).root.dataset.motion,'system');
assert.doesNotMatch(source, /geneograph-landing-motion|data-motion-control/);
const osMotion=scenario();osMotion.queries.motion.matches=true;osMotion.listeners.motion();assert.equal(osMotion.root.dataset.motion,'reduce');
assert.equal(scenario({'geneograph-landing-appearance':'dark'},false).root.dataset.theme,'dark');
assert.equal(scenario({},false,true).root.dataset.motion,'reduce');
assert.equal(scenario({},true,false,true).root.dataset.theme,'dark');
const styles=await readFile('src/core/palette.css','utf8');
assert.match(styles, /prefers-color-scheme: dark/);
assert.match(styles, /:root:not\(\[data-theme\]\)/);
const motionStyles=await readFile('src/core/base.css','utf8');
assert.match(motionStyles, /prefers-reduced-motion: reduce/);
assert.match(motionStyles, /html:not\(\[data-theme\]\) \.appearance-bar/);
// Form controls keep their component selectors so they outrank generic control styles.
assert.match(motionStyles, /\.research-form-row input, \.contact-field input, \.contact-field textarea\s*\{[^}]*border:\s*1px solid var\(--gg-outline\)/);
assert.match(motionStyles, /\.research-status\s*\{\s*color:\s*var\(--gg-status-success-accent\)/);
assert.match(motionStyles, /\[data-motion="reduce"\] \.button:hover\s*\{\s*transform:\s*none/);
assert.match(motionStyles, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.button:hover\s*\{\s*transform:\s*none/);
const showcaseStyles=await readFile('src/pages/showcase/showcase.css','utf8');
assert.match(showcaseStyles, /\[data-motion="reduce"\] \.gg-motion-example:hover\s*\{\s*transform:\s*none/);
assert.match(showcaseStyles, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.gg-motion-example:hover\s*\{\s*transform:\s*none/);
console.log('Pinned palette, contrast and appearance preferences passed');

await import('./header.test.js');

await import('./concept.test.js');

await import('./about.test.js');
