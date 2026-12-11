import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { languages } from '../../build/languages.js';

const source = await readFile('bin/assets/shared/forms.js', 'utf8');
for (const { id: language } of languages)
for (const formKind of ['contact', 'research'])
{
    const handlers = {};
    const button = { textContent: 'Submit', disabled: true };
    const status = { textContent: '' };
    const error = { hidden: true };
    const form = {
        elements: { email: { value: 'tester@example.org' } },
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
    vm.runInNewContext(source, { document });
    assert.equal(button.disabled, false);
    await handlers.submit({ preventDefault() {} });
    assert.ok(status.textContent);
    assert.equal(error.hidden, true);
    form.elements.email.value = 'failure@example.invalid';
    await handlers.submit({ preventDefault() {} });
    assert.equal(status.textContent, '');
    assert.equal(error.hidden, false);
    assert.equal(button.disabled, false);
}
console.log('Local form success and error behavior passed in every language');
