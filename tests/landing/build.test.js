import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, rm, mkdir, mkdtemp, cp, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

async function files(dir, prefix = '')
{
    const found = [];
    for (const entry of await readdir(path.join(dir, prefix), { withFileTypes: true }))
    {
        const name = path.posix.join(prefix, entry.name);
        if (entry.isDirectory()) found.push(...await files(dir, name));
        else if (entry.isFile()) found.push(name);
        else throw new Error('Unsupported output entry');
    }
    return found.sort();
}

const temporaryRoot = path.resolve('tests/temp');
await mkdir(temporaryRoot, { recursive: true });
const fixture = await mkdtemp(path.join(temporaryRoot, 'landing-failure-'));
try
{
    await cp('build', path.join(fixture, 'build'), { recursive: true });
    await mkdir(path.join(fixture, 'src'));
    await mkdir(path.join(fixture, 'bin'));
    await writeFile(path.join(fixture, 'bin', 'stale.txt'), 'stale');
    assert.throws(() => execFileSync(process.execPath, ['build/build.js', 'production'], { cwd: fixture, stdio: 'pipe' }));
    await assert.rejects(access(path.join(fixture, 'bin', 'stale.txt')));
}
finally
{
    await rm(fixture, { recursive: true, force: true });
}

const routes = [
    ['index.html', 'en', '/'], ['contact/index.html', 'en', '/contact/'],
    ['legal/index.html', 'en', '/legal/'], ['ru/index.html', 'ru', '/ru/'],
    ['ru/contact/index.html', 'ru', '/ru/contact/'], ['ru/legal/index.html', 'ru', '/ru/legal/']
];
const productionKeys = new Set();
for (const mode of ['production', 'local-test'])
{
    execFileSync(process.execPath, ['build/build.js', mode]);
    const output = await files('bin');
    assert.deepEqual(await readFile('bin/LICENSE.txt'), await readFile('LICENSE.txt'));
    const assets = JSON.parse(await readFile('build/assets-manifest.json', 'utf8'));
    const expected = [...assets, ...routes.map(route => route[0]), '404.html', 'ru/404.html', 'sitemap.xml', '_redirects'];
    if (mode === 'local-test') expected.push('_headers');
    assert.deepEqual(output, expected.sort());
    assert.ok(output.includes('sitemap.xml'));
    assert.ok(output.includes('404.html') && output.includes('ru/404.html'));
    const redirects = await readFile('bin/_redirects', 'utf8');
    assert.match(redirects, /^\/legal\.html \/legal\/ 301$/m);
    assert.match(redirects, /^\/ru\/legal\.html \/ru\/legal\/ 301$/m);
    for (const [file, home] of [['404.html', '/'], ['ru/404.html', '/ru/']])
    {
        const errorPage = await readFile(path.join('bin', file), 'utf8');
        assert.ok(errorPage.includes('href="/Main.css"'));
        assert.ok(errorPage.includes('href="' + home + '"'));
    }

    assert.ok(!output.some(name => /(?:^|\/)(?:node_modules|locales|pages)\//.test(name)));
    assert.ok(!output.some(name => /(?:privacy|licenses|contact|legal)\.html$/.test(name)));
    for (const [file, language, route] of routes)
    {
        const html = await readFile(path.join('bin', file), 'utf8');
        assert.match(html, new RegExp('<html[^>]+lang="' + language + '"'));
        assert.ok(html.includes('rel="canonical" href="https://geneograph.com' + route + '"'));
        assert.ok(html.includes('hreflang="en"') && html.includes('hreflang="ru"'));
        assert.doesNotMatch(html, /{{|{%|node_modules\/|__GENEO_/);
        assert.doesNotMatch(html, /<style\b|\son[a-z]+\s*=|\sstyle\s*=/i);
        assert.doesNotMatch(html, /<script\b(?![^>]*\bsrc=)[^>]*>/i);
        assert.match(html, /<main\b/);
        if (mode === 'local-test')
            assert.doesNotMatch(html, /api\.web3forms\.com\/submit|name="access_key"/);
        else
            for (const match of html.matchAll(/name="access_key" value="([^"]+)"/g)) productionKeys.add(match[1]);
        for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g))
        {
            const value = match[1].replaceAll('&amp;', '&');
            if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) continue;
            const relative = decodeURIComponent(value.split(/[?#]/)[0]);
            if (!relative)
            {
                const hash = value.split('#')[1];
                if (hash) assert.ok(html.includes('id="' + decodeURIComponent(hash) + '"'), 'Missing local anchor ' + hash);
                continue;
            }
            const target = relative.startsWith('/')
                ? path.join('bin', relative.slice(1))
                : path.resolve('bin', path.dirname(file), relative);
            assert.ok(path.resolve(target).startsWith(path.resolve('bin') + path.sep));
            const destination = await readFile(target);
            const hash = value.split('#')[1];
            if (hash && target.endsWith('.html'))
                assert.ok(destination.toString('utf8').includes('id="' + decodeURIComponent(hash) + '"'), 'Missing anchor ' + hash);

        }
    }
    if (mode === 'production') assert.ok(productionKeys.size, 'Expected production form configuration');
    if (mode === 'local-test')
    {
        for (const file of output.filter(name => /\.(?:html|css|js)$/.test(name)))
        {
            const content = await readFile(path.join('bin', file), 'utf8');
            for (const key of productionKeys) assert.ok(!content.includes(key), 'Production form key found in local output');
        }
    }
    const handler = await readFile('bin/ResearchGroup.js', 'utf8');
    if (mode === 'local-test')
    {
        assert.doesNotMatch(handler, /fetch\s*\(/);
        assert.match(handler, /@example\.invalid/);
        assert.match(await readFile('bin/_headers', 'utf8'), /noindex/);
    }
    else
    {
        assert.match(handler, /fetch\s*\(/);
        assert.match(await readFile('bin/contact/index.html', 'utf8'), /api\.web3forms\.com\/submit/);
        assert.ok(!output.includes('_headers'));
    }
}
console.log('Localized routes, metadata, assets, license and form isolation passed');
