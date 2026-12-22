// Local-test builds render forms with data-simulated and no form address:
// they never send anything, and an address ending in @example.invalid
// shows the error state. Their submit button stays disabled until this runs.
async function submitForm(form, check)
{
    if (form.hasAttribute('data-simulated'))
    {
        return !form.elements.email.value.endsWith('@example.invalid');
    }

    const turnstile = await check.token();
    const response = await fetch(form.action,
    {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
        },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), turnstile })
    });
    const result = await response.json();
    return response.ok && result.success === true;
}

class CheckError extends Error {}

let turnstileScript;
function loadTurnstile()
{
    turnstileScript ??= new Promise((resolve, reject) =>
    {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.onload = () => resolve(window.turnstile);
        script.onerror = () =>
        {
            script.remove();
            turnstileScript = undefined;
            reject(new CheckError());
        };
        document.head.append(script);
    });
    return turnstileScript;
}

// Cloudflare Turnstile tells visitors from bots. It loads only once a visitor
// starts a live form, and stays hidden unless it needs them to confirm.
function createCheck(form)
{
    const box = form.querySelector('[data-form-check]');
    let widget;
    let token = '';
    let stale = false;
    let waiting = null;

    function settle(value)
    {
        token = value;
        stale = !value;
        if (value) waiting?.resolve();
        else waiting?.reject(new CheckError());
        waiting = null;
        return true;
    }

    async function start()
    {
        const turnstile = await loadTurnstile();
        widget ??= turnstile.render(box,
        {
            sitekey: box.dataset.formCheck,
            language: document.documentElement.lang,
            theme: 'light',
            size: box.clientWidth < 300 ? 'compact' : 'normal',
            appearance: 'interaction-only',
            'response-field': false,
            callback: settle,
            'error-callback': () => settle(''),
            'timeout-callback': () => settle(''),
            'unsupported-callback': () => settle(''),
            'expired-callback': () => { token = ''; },
            'before-interactive-callback': () => { box.dataset.active = ''; },
            'after-interactive-callback': () => { delete box.dataset.active; }
        });
        return turnstile;
    }

    return {
        start: () => { start().catch(() => {}); },

        // Each token works once, so an attempt after a used or failed check
        // starts a new one.
        async token()
        {
            const turnstile = await start();
            if (stale)
            {
                stale = false;
                turnstile.reset(widget);
            }

            if (!token)
            {
                await new Promise((resolve, reject) => { waiting = { resolve, reject }; });
            }

            const value = token;
            token = '';
            stale = true;
            return value;
        }
    };
}

// Both forms keep one button state in data-state: "sending", then "sent". The
// button uses aria-disabled rather than disabled so it keeps keyboard focus.
function attachForm(formId, { success, sentLabel })
{
    const form = document.getElementById(formId + '-form');
    if (!form)
    {
        return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    const status = document.getElementById(formId + '-status');
    const error = document.getElementById(formId + '-error');
    const checkError = form.querySelector('[data-form-check-error]');
    const check = form.hasAttribute('data-simulated') ? null : createCheck(form);
    const buttonLabel = submitButton.textContent;
    let sentTimer = 0;

    if (form.hasAttribute('data-simulated'))
    {
        submitButton.disabled = false;
    }
    else
    {
        form.addEventListener('focusin', check.start, { once: true });
    }

    function showButton(state, label)
    {
        clearTimeout(sentTimer);
        submitButton.textContent = label;
        if (state)
        {
            form.dataset.state = state;
            submitButton.setAttribute('aria-disabled', 'true');
        }
        else
        {
            delete form.dataset.state;
            submitButton.removeAttribute('aria-disabled');
        }
    }

    form.addEventListener('submit', async (event) =>
    {
        event.preventDefault();
        if (form.dataset.state || !form.reportValidity())
        {
            return;
        }

        showButton('sending', formMessages.sending);
        status.textContent = '';
        error.hidden = true;
        checkError.hidden = true;

        try
        {
            if (!await submitForm(form, check))
            {
                throw new Error('Submission failed');
            }
        }
        catch (failure)
        {
            showButton('', buttonLabel);
            (failure instanceof CheckError ? checkError : error).hidden = false;
            return;
        }

        status.textContent = success;
        if (sentLabel)
        {
            // The button confirms briefly; the message next to it stays.
            form.reset();
            showButton('sent', sentLabel);
            sentTimer = setTimeout(() => showButton('', buttonLabel), 5000);
        }
        else
        {
            // The message takes the button's place until the address is edited.
            const focused = document.activeElement === submitButton;
            showButton('sent', buttonLabel);
            if (focused)
            {
                status.focus({ preventScroll: true });
            }
        }
    });

    // The browser words its own hints in the browser's language, not the page's.
    form.addEventListener('invalid', ({ target }) =>
    {
        target.setCustomValidity('');
        if (target.validity.valueMissing)
        {
            target.setCustomValidity(form.dataset.requiredMessage);
        }
        else if (target.validity.typeMismatch)
        {
            target.setCustomValidity(form.dataset.emailMessage);
        }
    }, true);

    form.addEventListener('input', ({ target }) =>
    {
        target.setCustomValidity('');
        if (form.dataset.state === 'sending')
        {
            return;
        }

        showButton('', buttonLabel);
        status.textContent = '';
    });
}

const formMessages = __GENEO_FORM_MESSAGES__;

attachForm('research', { success: formMessages.researchSuccess });
attachForm('contact', { success: formMessages.contactSuccess, sentLabel: formMessages.contactSent });
