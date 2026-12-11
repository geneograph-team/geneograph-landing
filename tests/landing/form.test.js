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
    const button = { textContent: 'Submit', disabled: simulated };
    const status = { textContent: '' };
    const error = { hidden: true };
    const form = {
        action: 'https://forms.example/submit',
        elements: { email: { value: 'tester@example.org' } },
        hasAttribute: name => simulated && name === 'data-simulated',
        querySelector: () => button,
        addEventListener: (name, fn) => { handlers[name] = fn; },
        reportValidity: () => true,
        setAttribute() {},
        removeAttribute() {},
        reset() {}
    };
    const document = {
        documentElement: { lang: language },
        getElementById(id) { return ({ [formKind + '-form']:form, [formKind + '-status']:status, [formKind + '-error']:error })[id] || null; }
    };
    const fetch = async (url, options) =>
    {
        requests.push({ url, options });
        return { ok: serviceAccepts, json: async () => ({ success: serviceAccepts }) };
    };
    class FormData { constructor() { return []; } }
    vm.runInNewContext(source, { document, fetch, FormData });
    assert.equal(button.disabled, false, 'Submit is enabled once the script runs');
    await handlers.submit({ preventDefault() {} });
    assert.ok(status.textContent);
    assert.equal(error.hidden, true);
    if (simulated) form.elements.email.value = 'failure@example.invalid';
    else serviceAccepts = false;
    await handlers.submit({ preventDefault() {} });
    assert.equal(status.textContent, '');
    assert.equal(error.hidden, false);
    assert.equal(button.disabled, false);
    assert.equal(requests.length, simulated ? 0 : 2, simulated ? 'Simulated forms never send' : 'Live forms post to their action');
    if (!simulated) assert.ok(requests.every(request => request.url === form.action && request.options.method === 'POST'));
}
console.log('Simulated and live form success and error behavior passed in every language');
