import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { brotliDecompressSync } from 'node:zlib';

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
const paletteCss = await readFile('src/assets/palette.css', 'utf8');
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

// Reads the cmap table from a WOFF2 file: table directory, then one Brotli stream.
function woff2Cmap(file)
{
    assert.equal(file.toString('ascii', 0, 4), 'wOF2', 'Not a WOFF2 font');
    const tableCount = file.readUInt16BE(12), compressedSize = file.readUInt32BE(20);
    let at = 48, offset = 0, cmap = null;
    const base128 = () =>
    {
        let value = 0;
        for (let i = 0; i < 5; i++)
        {
            const byte = file[at++];
            value = value * 128 + (byte & 0x7f);
            if (!(byte & 0x80)) return value;
        }
        throw new Error('Invalid UIntBase128');
    };
    for (let i = 0; i < tableCount; i++)
    {
        const flags = file[at++], tag = flags & 0x3f, version = flags >> 6;
        if (tag === 0x3f) at += 4;
        const length = base128();
        const transformed = tag === 10 || tag === 11 ? version !== 3 : version !== 0;
        const stored = transformed ? base128() : length;
        if (tag === 0) cmap = { offset, length };
        offset += stored;
    }
    assert.ok(cmap, 'Missing cmap');
    return brotliDecompressSync(file.subarray(at, at + compressedSize)).subarray(cmap.offset, cmap.offset + cmap.length);
}

function hasGlyph(font, codepoint)
{
    const cmap = 0;
    const count=font.readUInt16BE(cmap+2);
    for(let i=0;i<count;i++)
    {
        const sub=cmap+font.readUInt32BE(cmap+4+i*8+4), format=font.readUInt16BE(sub);
        if(format===12)
        {
            const n=font.readUInt32BE(sub+12);
            for(let j=0;j<n;j++)
            {
                const at=sub+16+j*12,start=font.readUInt32BE(at),end=font.readUInt32BE(at+4);
                if(codepoint>=start && codepoint<=end && font.readUInt32BE(at+8)+(codepoint-start)!==0) return true;
            }
        }
        else if(format===4 && codepoint<=0xffff)
        {
            const n=font.readUInt16BE(sub+6)/2,end=sub+14,start=end+2*n+2,delta=start+2*n,range=delta+2*n;
            for(let j=0;j<n;j++)
            {
                const first=font.readUInt16BE(start+2*j),last=font.readUInt16BE(end+2*j);
                if(codepoint<first||codepoint>last)continue;
                const d=font.readInt16BE(delta+2*j),r=font.readUInt16BE(range+2*j);
                if(!r)return ((codepoint+d)&0xffff)!==0;
                const at=range+2*j+r+2*(codepoint-first);
                if(at+2<=font.length){const glyph=font.readUInt16BE(at);return glyph!==0&&((glyph+d)&0xffff)!==0;}
            }
        }
    }
    return false;
}
const characters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя';
for(const file of ['src/fonts/EBGaramond-Variable.woff2','src/fonts/EBGaramond-Italic-Variable.woff2','src/fonts/Manrope-Variable.woff2'])
{
    const font=woff2Cmap(await readFile(file));
    for(const character of characters) assert.ok(hasGlyph(font,character.codePointAt(0)), file+' missing '+character);
}
const source=await readFile('src/assets/appearance.js','utf8');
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
const styles=await readFile('src/assets/palette.css','utf8');
assert.match(styles, /prefers-color-scheme: dark/);
assert.match(styles, /:root:not\(\[data-theme\]\)/);
const motionStyles=await readFile('src/assets/theme.css','utf8');
assert.match(motionStyles, /prefers-reduced-motion: reduce/);
assert.match(motionStyles, /html:not\(\[data-theme\]\) \.appearance-bar/);
// Form controls keep their component selectors so they outrank generic control styles.
assert.match(motionStyles, /\.research-form-row input, \.contact-field input, \.contact-field textarea\s*\{[^}]*border:\s*1px solid var\(--gg-outline\)/);
assert.match(motionStyles, /\.research-status\s*\{\s*color:\s*var\(--gg-status-success-accent\)/);
assert.match(motionStyles, /\[data-motion="reduce"\] \.button:hover\s*\{\s*transform:\s*none/);
assert.match(motionStyles, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.button:hover\s*\{\s*transform:\s*none/);
const showcaseStyles=await readFile('build/showcase.css','utf8');
assert.match(showcaseStyles, /\[data-motion="reduce"\] \.gg-motion-example:hover\s*\{\s*transform:\s*none/);
assert.match(showcaseStyles, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.gg-motion-example:hover\s*\{\s*transform:\s*none/);
console.log('Pinned palette, contrast, EN/RU font coverage and appearance preferences passed');

await import('./header.test.js');

await import('./concept.test.js');

await import('./about.test.js');
