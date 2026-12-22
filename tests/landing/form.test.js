import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { languages } from '../../build/languages.js';

// The same script serves both build modes: simulated forms (local-test markup)
// must never call fetch, while live forms post to their action.
const source = await readFile('bin/assets/shared/forms.js', 'utf8');
for (const simulated of [true, false])
for (const { id: language } of languages)
for (const formKind of ['contact', 'research'])
{
    const handlers = {};
    const requests = [];
    let serviceAccepts = true;
    const timers = [];
    let resets = 0;
    const button = { textContent: 'Submit', disabled: simulated, setAttribute() {}, removeAttribute() {} };
    const status = { textContent: '', focused: false, focus() { this.focused = true; } };
    const error = { hidden: true };
    const checkError = { hidden: true };
    const checkBox = { dataset: { formCheck: 'public-key' }, clientWidth: 400 };
    const scripts = [];
    let checks = 0;
    let passes = true;
    let options;
    // Stands in for Cloudflare Turnstile; every check answers on its own.
    const runCheck = () => setImmediate(() => passes ? options.callback('token-' + ++checks) : options['error-callback']());
    const window = { turnstile: {
        render(box, given) { assert.equal(box, checkBox); options = given; runCheck(); return 'widget'; },
        reset: runCheck
    } };
    const form = {
        dataset: { requiredMessage: 'Required', emailMessage: 'Email' },
        action: 'https://forms.example/submit',
        elements: { email: { value: 'tester@example.org' } },
        hasAttribute: name => simulated && name === 'data-simulated',
        querySelector: selector => ({ '[data-form-check]': checkBox, '[data-form-check-error]': checkError })[selector] || button,
        addEventListener: (name, fn) => { handlers[name] = fn; },
        reportValidity: () => true,
        reset() { resets += 1; }
    };
    const document = {
        activeElement: button,
        documentElement: { lang: language },
        head: { append(script) { scripts.push(script); setImmediate(() => script.onload()); } },
        createElement: () => ({ remove() {} }),
        getElementById(id) { return ({ [formKind + '-form']:form, [formKind + '-status']:status, [formKind + '-error']:error })[id] || null; }
    };
    const fetch = async (url, options) =>
    {
        requests.push({ url, options });
        return { ok: serviceAccepts, json: async () => ({ success: serviceAccepts }) };
    };
    class FormData { constructor() { return []; } }
    vm.runInNewContext(source, { document, window, fetch, FormData, setTimeout: callback => timers.push(callback), clearTimeout() {} });
    assert.equal(button.disabled, false, 'Submit is enabled once the script runs');
    assert.equal(scripts.length, 0, 'The spam check waits for the visitor');
    assert.equal(Boolean(handlers.focusin), !simulated, 'Simulated forms never load the spam check');
    handlers.focusin?.();
    const field = { validity: { valueMissing: true }, setCustomValidity(text) { this.message = text; } };
    handlers.invalid({ target: field });
    assert.equal(field.message, 'Required', 'Empty fields use the page language');
    field.validity = { typeMismatch: true };
    handlers.invalid({ target: field });
    assert.equal(field.message, 'Email', 'Mistyped addresses use the page language');
    handlers.input({ target: field });
    assert.equal(field.message, '', 'Editing a field clears its message');
    await handlers.submit({ preventDefault() {} });
    assert.ok(status.textContent);
    assert.equal(error.hidden, true);
    assert.equal(form.dataset.state, 'sent');
    await handlers.submit({ preventDefault() {} });
    assert.equal(requests.length, simulated ? 0 : 1, 'A confirmed form is not sent twice');
    if (formKind === 'contact')
    {
        // The button confirms, then returns; the message stays.
        assert.notEqual(button.textContent, 'Submit');
        assert.equal(resets, 1);
        timers.shift()();
        assert.ok(status.textContent);
    }
    else
    {
        // The message replaces the button until the address is edited.
        assert.equal(status.focused, true);
        assert.equal(timers.length + resets, 0);
        handlers.input({ target: { setCustomValidity() {} } });
        assert.equal(status.textContent, '');
    }
    assert.equal(button.textContent, 'Submit');
    assert.equal(form.dataset.state, undefined);
    if (simulated) form.elements.email.value = 'failure@example.invalid';
    else serviceAccepts = false;
    await handlers.submit({ preventDefault() {} });
    assert.equal(status.textContent, '');
    assert.equal(error.hidden, false);
    assert.equal(form.dataset.state, undefined, 'A failed form can be sent again');
    assert.equal(checkError.hidden, true);
    assert.equal(requests.length, simulated ? 0 : 2, simulated ? 'Simulated forms never send' : 'Live forms post to their action');
    if (simulated)
    {
        assert.equal(scripts.length, 0);
        continue;
    }

    assert.ok(requests.every(request => request.url === form.action && request.options.method === 'POST'));
    assert.deepEqual(requests.map(request => JSON.parse(request.options.body).turnstile), ['token-1', 'token-2'], 'Every attempt sends a new token');
    assert.equal(options.sitekey, 'public-key');
    assert.equal(options.language, language);

    // A failed check has its own message, sends nothing and can be repeated.
    serviceAccepts = true;
    passes = false;
    await handlers.submit({ preventDefault() {} });
    assert.equal(checkError.hidden, false);
    assert.equal(error.hidden, true);
    assert.equal(requests.length, 2);
    passes = true;
    await handlers.submit({ preventDefault() {} });
    assert.equal(checkError.hidden, true);
    assert.equal(requests.length, 3);
    assert.equal(scripts.length, 1);
}

// A blocked Turnstile script shows the check message and is tried again.
{
    const handlers = {};
    const scripts = [];
    const parts = { '[data-form-check]': { dataset: {} }, '[data-form-check-error]': { hidden: true } };
    const form = {
        dataset: {}, hasAttribute: () => false, reportValidity: () => true,
        querySelector: selector => parts[selector] || { setAttribute() {}, removeAttribute() {} },
        addEventListener: (name, fn) => { handlers[name] = fn; }
    };
    const document = {
        documentElement: { lang: 'en' },
        head: { append(script) { scripts.push(script); setImmediate(() => script.onerror()); } },
        createElement: () => ({ remove() {} }),
        getElementById: id => id === 'contact-form' ? form : id.startsWith('contact') ? { hidden: true } : null
    };
    vm.runInNewContext(source, { document, window: {}, fetch() { assert.fail('Nothing is sent'); }, setTimeout, clearTimeout });
    for (const attempt of [1, 2])
    {
        await handlers.submit({ preventDefault() {} });
        assert.equal(parts['[data-form-check-error]'].hidden, false);
        assert.equal(scripts.length, attempt);
    }
}
console.log('Simulated and live form success and error behavior passed in every language');
