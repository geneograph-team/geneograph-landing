import assert from 'node:assert/strict';
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve('tests/temp');
await mkdir(root, { recursive: true });
const fixture = await mkdtemp(path.join(root, 'pseudo-build-'));
try
{
    for (const dir of ['build', 'src', 'locales']) await cp(dir, path.join(fixture, dir), { recursive: true });
    await cp('package.json', path.join(fixture, 'package.json'));
    execFileSync(process.execPath, ['build/build.js', 'local-test'], {
        cwd: fixture, env: { ...process.env, GENEOGRAPH_PSEUDO_LOCALE: '1' }, stdio: 'pipe'
    });
    const output = await readFile(path.join(fixture, 'bin/qa/contact/index.html'), 'utf8');
    assert.match(output, /lang="ar" dir="rtl"/);
    assert.match(output, /\[expanded\]/);
    assert.match(output, /Product \[expanded\]/);
    assert.doesNotMatch(output, /href="[^"]*\/whats-new\/index\.html"/);
    assert.doesNotMatch(output, /api\.web3forms\.com\/submit|name="access_key"/);
    assert.match(await readFile(path.join(fixture, 'bin/sitemap.xml'), 'utf8'), /\/qa\//);
    const about = await readFile(path.join(fixture, 'bin/qa/about/index.html'), 'utf8');
    assert.match(about, /lang="ar" dir="rtl"/);
    assert.match(about, /class="about-page"/);
    assert.match(about, /\[expanded\]/);
    assert.match(about, /href="https:\/\/geneograph\.com\/qa\/about\/"/);

    const help = await readFile(path.join(fixture, 'bin/qa/help/index.html'), 'utf8');
    assert.match(help, /lang="ar" dir="rtl"/);
    assert.match(help, /class="help-page"/);
    assert.match(help, /\[expanded\]/);
    assert.equal((help.match(/<details class="help-question">/g) || []).length, 20);

    // Register a third real locale in the isolated checkout without changing page templates.
    const registry = path.join(fixture, 'build/languages.js');
    const registryText = await readFile(registry, 'utf8');
    await writeFile(registry, registryText.replace('\n];', `,\n    { id: 'fr', name: 'Français', prefix: 'fr/', dir: 'ltr', demoLanguage: null, sampleProjectBadge: true, longHeadlines: false }\n];`));
    await cp(path.join(fixture, 'locales/en.json'), path.join(fixture, 'locales/fr.json'));
    execFileSync(process.execPath, ['build/build.js', 'local-test'], { cwd: fixture, stdio: 'pipe' });
    const third = await readFile(path.join(fixture, 'bin/fr/index.html'), 'utf8');
    assert.match(third, /lang="fr"/);
    assert.doesNotMatch(third, /data-long-headlines/);
    assert.match(third, /demo\.geneograph\.com\/welcome\/en/);
    assert.doesNotMatch(third, /demo\.geneograph\.com\/welcome\/fr/);
    assert.match(third, /hreflang="fr"/);
    assert.match(third, />Français · FR[ <]/);
    assert.match(await readFile(path.join(fixture, 'bin/fr/about/index.html'), 'utf8'), /hreflang="fr"/);

    // Replacement sequences in translations must reach generated scripts literally.
    const catalogFile = path.join(fixture, 'locales/en.json');
    const catalog = JSON.parse(await readFile(catalogFile, 'utf8'));
    const literal = "Costs $& and $' and $` and $$";
    catalog.form.sending = literal;
    catalog.language.action = literal;
    await writeFile(catalogFile, JSON.stringify(catalog));
    execFileSync(process.execPath, ['build/build.js', 'local-test'], { cwd: fixture, stdio: 'pipe' });
    for (const script of ['bin/assets/shared/forms.js', 'bin/assets/core/language.js'])
    {
        const output = await readFile(path.join(fixture, script), 'utf8');
        assert.ok(output.includes(JSON.stringify(literal).slice(1, -1)), script + ' keeps replacement sequences literal');
        assert.doesNotMatch(output, /__GENEO_/);
    }

    const template = path.join(fixture, 'src/pages/contact/contact.njk');
    await writeFile(template, (await readFile(template, 'utf8')).replace('{% block body %}', "{% block body %}{{ 'absent.from.every.catalog' | tr(locale.id) }}"));
    assert.throws(() => execFileSync(process.execPath, ['build/build.js', 'local-test'], { cwd: fixture, stdio: 'pipe' }), error => /Missing translation en: absent.from.every.catalog/.test(String(error.stderr)));
    await assert.rejects(access(path.join(fixture, 'bin')));

}
finally
{
    await rm(fixture, { recursive: true, force: true });
}
assert.doesNotMatch(await readFile('bin/sitemap.xml', 'utf8'), /\/qa\//);
console.log('Full unpublished pseudo-locale build passed');
