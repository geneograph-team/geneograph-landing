// Local-test builds render forms with data-simulated and no form address:
// they never send anything, and an address ending in @example.invalid
// shows the error state. Their submit button stays disabled until this runs.
async function submitForm(form)
{
    if (form.hasAttribute('data-simulated'))
    {
        return !form.elements.email.value.endsWith('@example.invalid');
    }

    const response = await fetch(form.action,
    {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
        },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const result = await response.json();
    return response.ok && result.success === true;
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
    const buttonLabel = submitButton.textContent;
    let sentTimer = 0;

    if (form.hasAttribute('data-simulated'))
    {
        submitButton.disabled = false;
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

        try
        {
            if (!await submitForm(form))
            {
                throw new Error('Submission failed');
            }
        }
        catch
        {
            showButton('', buttonLabel);
            error.hidden = false;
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
