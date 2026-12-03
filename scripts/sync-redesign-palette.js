import { readFile, writeFile } from 'node:fs/promises';
const source = 'build/redesign/palette-source/';
const destination = 'build/redesign/assets/palette.css';
const revision = '9bfcb00e9f94423c618d385bfafd98a704375111';
const palette = JSON.parse(await readFile(source + 'geneograph-v3.json', 'utf8'));
const prototypeCss = await readFile(source + 'geneograph-v3.css', 'utf8');
if (palette.metadata.version !== '3.3.0') throw new Error('Unexpected palette version');
const kebab = name => name.replace(/[A-Z]/g, character => '-' + character.toLowerCase());
function declarations(theme)
{
    const start = prototypeCss.indexOf('[data-theme="' + theme + '"] {');
    if (start < 0) throw new Error('Missing prototype theme ' + theme);
    const block = prototypeCss.slice(start, prototypeCss.indexOf('\n}', start));
    const output = [];
    function add(sourceName, targetName, value)
    {
        const expression = new RegExp(sourceName + ':\\s*(' + value + ')\\b', 'i');
        if (!expression.test(block)) throw new Error('Palette JSON/CSS mismatch: ' + theme + ' ' + sourceName);
        output.push('    ' + targetName + ': ' + value + ';');
    }
    for (const [name, value] of Object.entries(palette.foundations[theme]))
        add('--gg-' + kebab(name), '--gg-' + kebab(name), value);
    for (const [name, value] of Object.entries(palette.m3RoleAliases[theme]))
        add('--md-sys-color-' + kebab(name), '--gg-role-' + kebab(name), value);
    for (const [family, entry] of Object.entries(palette.accentFamilies))
        for (const [role, value] of Object.entries(entry[theme]))
            add('--gg-accent-' + family + '-' + kebab(role), '--gg-accent-' + family + '-' + kebab(role), value);
    for (const [name, entry] of Object.entries(palette.statuses))
        for (const [role, value] of Object.entries(entry[theme]))
            add('--gg-status-' + kebab(name) + '-' + kebab(role), '--gg-status-' + kebab(name) + '-' + kebab(role), value);
    return output.join('\n');
}
const light = declarations('light'), dark = declarations('dark');
const output = '/* Prototype GeneoGraph palette v3.3.0; revision ' + revision + '. */\n:root, [data-theme="light"] {\n    color-scheme: light;\n' + light + '\n}\n@media (prefers-color-scheme: dark) {\n    :root:not([data-theme]) {\n        color-scheme: dark;\n' + dark + '\n    }\n}\n[data-theme="dark"] {\n    color-scheme: dark;\n' + dark + '\n}\n';
if (process.argv[2] === '--write') await writeFile(destination, output);
else if (process.argv.length === 2 || process.argv[2] === '--verify')
{
    if (await readFile(destination, 'utf8') !== output) throw new Error('Generated palette differs; run node scripts/sync-redesign-palette.js --write');
}
else throw new Error('Use --verify or --write');
console.log('Prototype palette snapshot and redesign mapping match.');
