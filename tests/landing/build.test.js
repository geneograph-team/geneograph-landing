import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function files(dir, prefix = '')
{
    const result = [];
    for (const entry of await readdir(path.join(dir, prefix), { withFileTypes: true }))
    {
        const name = path.join(prefix, entry.name);
        if (entry.isDirectory()) result.push(...await files(dir, name));
        else result.push(name);
    }
    return result.sort();
}

// A rejected source allowlist must not leave the previous artifact usable.
const tempRoot = path.resolve('tests/temp');
await mkdir(tempRoot, { recursive: true });
const fixture = await mkdtemp(path.join(tempRoot, 'allowlist-'));
if (!path.resolve(fixture).startsWith(tempRoot + path.sep)) throw new Error('Unexpected temporary path');
try
{
    await mkdir(path.join(fixture, 'src'));
    await mkdir(path.join(fixture, 'bin'));
    await mkdir(path.join(fixture, 'build'));
    await writeFile(path.join(fixture, 'src', 'unexpected.txt'), 'unexpected');
    await writeFile(path.join(fixture, 'bin', 'stale.txt'), 'stale');
    await writeFile(path.join(fixture, 'build', 'assets-manifest.json'), '[]');
    assert.throws(() => execFileSync(process.execPath, [path.resolve('build/build.js'), 'production'], { cwd: fixture, stdio: 'pipe' }));
    await assert.rejects(access(path.join(fixture, 'bin', 'stale.txt')));
}
finally
{
    await rm(fixture, { recursive: true, force: true });
}

const source = await files('src');
execFileSync(process.execPath, ['build/build.js', 'production']);
assert.deepEqual(await files('bin'), source);
for (const name of source)
{
    assert.deepEqual(await readFile(path.join('bin', name)), await readFile(path.join('src', name)), `Production changed ${name}`);
}

execFileSync(process.execPath, ['build/build.js', 'local-test']);
assert.deepEqual(await files('bin'), [...source, '_headers'].sort());
const changed = new Set(['index.html', 'contact.html', path.join('ru', 'index.html'), path.join('ru', 'contact.html'), 'ResearchGroup.js']);
for (const name of source)
{
    const out = await readFile(path.join('bin', name));
    if (!changed.has(name)) assert.deepEqual(out, await readFile(path.join('src', name)), `Local test changed ${name}`);
}
for (const name of [...changed].filter(name => name.endsWith('.html')))
{
    const html = await readFile(path.join('bin', name), 'utf8');
    assert.doesNotMatch(html, /api\.web3forms\.com\/submit|name="access_key"/);
    assert.match(html, /type="submit" disabled/);
    assert.match(html, /Local test only|Локальная проверка/);
}
const productionKeys = new Set();
for (const name of [...changed].filter(name => name.endsWith('.html')))
{
    const html = await readFile(path.join('src', name), 'utf8');
    for (const match of html.matchAll(/name="access_key" value="([^"]+)"/g)) productionKeys.add(match[1]);
}
assert.ok(productionKeys.size > 0, 'Expected production form keys');
for (const name of source.filter(name => /\.(html|css|js)$/.test(name)))
{
    const output = await readFile(path.join('bin', name), 'utf8');
    for (const key of productionKeys) assert.ok(!output.includes(key), `Production form key found in ${name}`);
}
const handler = await readFile('bin/ResearchGroup.js', 'utf8');
assert.doesNotMatch(handler, /fetch\s*\(/);
assert.match(handler, /@example\.invalid/);
assert.match(await readFile('bin/_headers', 'utf8'), /noindex/);
for (const name of source.filter(name => name.endsWith('.html')))
{
    const html = await readFile(path.join('bin', name), 'utf8');
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g))
    {
        const value = match[1];
        if (/^(?:[a-z]+:|\/\/|#)/i.test(value)) continue;
        const relative = decodeURIComponent(value.split(/[?#]/)[0]);
        if (!relative) continue;
        const target = relative.startsWith('/')
            ? path.join('bin', relative.slice(1))
            : path.join('bin', path.dirname(name), relative);
        try
        {
            await readFile(target);
        }
        catch (error)
        {
            if (error.code === 'EISDIR') await readFile(path.join(target, 'index.html'));
            else throw new Error(`Missing local target ${value} in ${name}`, { cause: error });
        }
    }
}
console.log('Production parity, local form isolation and local HTML links passed');
