import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../../worker/index.js';

const origin = 'https://geneograph.com';
const addresses = { CONTACT_ADDRESS: 'contact@example.org', EARLY_ACCESS_ADDRESS: 'signups@example.org' };
const contact = { email: 'anna@example.org', subject: 'Question', message: 'Hello', language: 'en', turnstile: 'token' };
const signup = { email: 'anna@example.org', research_notice_version: '2026-12-20.2', language: 'ru', turnstile: 'token' };

// Stands in for Cloudflare's check of the page's Turnstile token.
const checked = [];
let checkFails = false;
globalThis.fetch = async (url, options) =>
{
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    if (checkFails) throw new TypeError('Network error');
    const body = JSON.parse(options.body);
    checked.push(body);
    return Response.json({ success: body.response === 'token' });
};

// Posts to the Worker with stand-ins for Cloudflare's services.
async function post(path, fields, { headers = {}, allowed = true, sendError, native = false, body } = {})
{
    const sent = [];
    const env = {
        ...addresses,
        TURNSTILE_SECRET: 'secret',
        ASSETS: { fetch: async () => new Response('asset') },
        FORM_LIMIT: { limit: async () => ({ success: allowed }) },
        EMAIL: { async send(message) { if (sendError) throw sendError; sent.push(message); } }
    };
    const response = await worker.fetch(new Request(origin + path, {
        method: 'POST',
        headers: {
            Origin: origin,
            'Content-Type': native ? 'application/x-www-form-urlencoded' : 'application/json',
            Accept: native ? 'text/html' : 'application/json',
            ...headers
        },
        body: body ?? (native ? new URLSearchParams(fields).toString() : JSON.stringify(fields))
    }), env);
    return { response, sent };
}

async function rejects(status, ...args)
{
    const { response, sent } = await post(...args);
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { success: false });
    assert.equal(sent.length, 0);
}

{
    const { response, sent } = await post('/api/contact', contact);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, addresses.CONTACT_ADDRESS);
    assert.equal(sent[0].replyTo, contact.email, 'Replies go to the visitor');
    assert.match(sent[0].subject, /^\[Contact\] Question · \d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    assert.match(sent[0].text, /^Hello\n/);
    assert.ok(!sent[0].text.includes('token'));
    assert.deepEqual(checked, [{ secret: 'secret', response: 'token' }]);
}
{
    const { sent } = await post('/api/early-access', signup);
    assert.equal(sent[0].to, addresses.EARLY_ACCESS_ADDRESS);
    assert.match(sent[0].text, /Consent notice: 2026-12-20\.2\nNotice language: ru\nSigned up: \d{4}-/);
}

// The repository is public: the sender is limited here, while the receiving
// addresses stay in Worker secrets.
const config = JSON.parse(await readFile('wrangler.jsonc', 'utf8'));
const [binding] = config.send_email;
assert.deepEqual(binding.allowed_sender_addresses, [(await post('/api/contact', contact)).sent[0].from.email]);
for (const file of ['worker/index.js', 'wrangler.jsonc'])
{
    const published = (await readFile(file, 'utf8')).match(/[\w.+-]+@geneograph\.com/g);
    assert.deepEqual([...new Set(published)], ['website@geneograph.com'], file + ' names no receiving address');
}
assert.deepEqual(config.assets.run_worker_first, ['/api/*']);

// Page limits hold on the server, including line breaks and header injection.
const longest = { ...contact, subject: 'я'.repeat(120), message: ('я'.repeat(99) + '\r\n').repeat(49) + 'я'.repeat(100) };
assert.equal((await post('/api/contact', longest, { native: true })).sent.length, 1);
await rejects(400, '/api/contact', { ...contact, message: 'x'.repeat(5001) });
await rejects(400, '/api/contact', { ...contact, subject: 'x'.repeat(121) });
await rejects(400, '/api/contact', { ...contact, message: '  ' });
assert.match((await post('/api/contact', { ...contact, subject: 'A\r\nBcc: b@example.org' })).sent[0].subject, /^\[Contact\] A Bcc: b@example\.org · [\d: -]+$/);
for (const email of ['', 'anna', 'anna@example', 'a@example.org\nBcc: b@example.org', 'a@example.org,b@example.org', 'A <a@example.org>', 'x'.repeat(250) + '@example.org', null, {}])
{
    await rejects(400, '/api/contact', { ...contact, email });
}
await rejects(400, '/api/early-access', { email: 'anna@example.org', turnstile: 'token' });
await rejects(400, '/api/contact', { ...contact, botcheck: 'on' });
await rejects(400, '/api/contact', contact, { body: '{' });
await rejects(400, '/api/contact', contact, { body: 'null' });
await rejects(400, '/api/contact', contact, { headers: { 'Content-Type': 'text/plain' } });
await rejects(400, '/api/contact', { ...contact, extra: 'x'.repeat(70000) });
await rejects(403, '/api/contact', contact, { headers: { Origin: 'https://example.org' } });
await rejects(429, '/api/contact', contact, { allowed: false });

// Nothing is sent without a passed spam check, or when it cannot be made.
{
    const original = console;
    globalThis.console = { ...original, warn() {}, error() {} };
    for (const turnstile of [undefined, '', {}, 'forged', 'x'.repeat(2049)])
    {
        await rejects(403, '/api/contact', { ...contact, turnstile });
        await rejects(403, '/api/early-access', { ...signup, turnstile });
    }
    checkFails = true;
    await rejects(502, '/api/contact', contact);
    checkFails = false;
    globalThis.console = original;
}

// A failed email is reported to the visitor, and logs carry no personal data.
{
    const logged = [];
    const original = console.error;
    console.error = (...values) => logged.push(values.join(' '));
    await rejects(502, '/api/contact', contact, { sendError: Object.assign(new Error('anna@example.org refused'), { code: 'E_DELIVERY_FAILED' }) });
    console.error = original;
    assert.deepEqual(logged, ['Form email failed: contact E_DELIVERY_FAILED']);
}

// A plain form post carries no token and returns to the page's error message.
for (const [path, fields, options, location] of [
    ['/api/contact', { ...contact, turnstile: '' }, {}, '/contact/#contact-error'],
    ['/api/contact', { ...contact, language: 'ru' }, { allowed: false }, '/ru/contact/#contact-error'],
    ['/api/early-access', { ...signup, turnstile: '' }, {}, '/ru/#research-error'],
    ['/api/early-access', { ...signup, turnstile: '', language: '//example.org' }, {}, '/#research-error']
])
{
    const { response } = await post(path, fields, { native: true, ...options });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('Location'), location);
}

// Everything else stays with the static site.
const env = { ASSETS: { fetch: async () => new Response('missing', { status: 404 }) } };
assert.equal((await worker.fetch(new Request(origin + '/missing'), env)).status, 404);
assert.equal((await worker.fetch(new Request(origin + '/api/other'), env)).status, 404);
assert.equal((await worker.fetch(new Request(origin + '/api/contact'), env)).status, 405);
console.log('Form Worker validation, delivery, limits and spam check passed');
