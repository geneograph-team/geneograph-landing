import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const mode = process.argv[2];
if (!['production', 'local-test'].includes(mode))
{
    throw new Error('Choose production or local-test');
}

async function sourceFiles(directory, prefix = '')
{
    const result = [];
    for (const entry of await readdir(path.join(directory, prefix), { withFileTypes: true }))
    {
        const name = path.posix.join(prefix, entry.name);
        if (entry.isDirectory()) result.push(...await sourceFiles(directory, name));
        else if (entry.isFile()) result.push(name);
        else throw new Error(`Unsupported source entry: ${name}`);
    }
    return result.sort();
}

await rm('bin', { recursive: true, force: true });
const allowed = JSON.parse(await readFile('build/assets-manifest.json', 'utf8'));
if (JSON.stringify(await sourceFiles('src')) !== JSON.stringify(allowed))
{
    throw new Error('Source files differ from the build allowlist');
}
await cp('src', 'bin', { recursive: true });

if (mode === 'local-test')
{
    const pages = ['index.html', 'contact.html', 'ru/index.html', 'ru/contact.html'];
    for (const page of pages)
    {
        const filename = path.join('bin', page);
        let html = await readFile(filename, 'utf8');
        const endpoint = 'action="https://api.web3forms.com/submit" method="POST"';
        const key = /\s*<input type="hidden" name="access_key" value="[^"]+">/;
        if (!html.includes(endpoint) || !key.test(html))
        {
            throw new Error(`Unexpected form structure: ${page}`);
        }
        html = html.replace(endpoint, 'action="#" method="GET"');
        html = html.replace(key, '');
        const notice = page.startsWith('ru/')
            ? 'Локальная проверка: данные формы не отправляются.'
            : 'Local test only: this form does not send data.';
        html = html.replace('type="submit"', 'type="submit" disabled');
        html = html.replace('</form>', `<p role="status">${notice}</p></form>`);
        await writeFile(filename, html);
    }

    const filename = 'bin/ResearchGroup.js';
    let js = await readFile(filename, 'utf8');
    const start = js.indexOf('            const response = await fetch(form.action,');
    const end = js.indexOf('            if (!response.ok || result.success !== true)', start);
    if (start < 0 || end < 0)
    {
        throw new Error('Unexpected form handler structure');
    }
    js = js.slice(0, start) + "            const response = { ok: !form.elements.email.value.endsWith('@example.invalid') };\n            const result = { success: response.ok };\n" + js.slice(end);
    const anchor = "    form.addEventListener('submit', async (event) =>";
    if (!js.includes(anchor))
    {
        throw new Error('Form initialization anchor missing');
    }
    js = js.replace(anchor, "    submitButton.disabled = false;\n\n" + anchor);
    await writeFile(filename, js);
    await writeFile('bin/_headers', '/*\n  X-Robots-Tag: noindex, nofollow\n');
}

const license = await readFile('LICENSE.txt');
if (!license.equals(await readFile('bin/LICENSE.txt')))
{
    throw new Error('Distributed license differs from the root license');
}

async function validate(directory)
{
    for (const entry of await readdir(directory, { withFileTypes: true }))
    {
        const filename = path.join(directory, entry.name);
        if (entry.isDirectory())
        {
            await validate(filename);
        }
        else if (/\.(html|css|js)$/.test(entry.name))
        {
            const content = await readFile(filename, 'utf8');
            if (content.includes('node_modules/') || (mode === 'local-test' && /api\.web3forms\.com\/submit|name="access_key"/.test(content)))
            {
                throw new Error(`Unsafe output: ${filename}`);
            }
        }
    }
}
await validate('bin');
console.log(`Built ${mode} artifact`);
