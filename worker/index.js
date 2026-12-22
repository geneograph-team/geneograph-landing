import { defaultLanguage, languages } from '../build/languages.js';

// Runs only for the form addresses under /api/ and for requests no static file
// matches. Form content is emailed to the project mailbox and never stored or
// logged here. The receiving addresses are private Worker secrets, named by
// each form's recipient.
const sender = { email: 'website@geneograph.com', name: 'GeneoGraph website' };
const maxBodyLength = 65536;

const forms = {
    '/api/contact':
    {
        page: 'contact/',
        id: 'contact',
        recipient: 'CONTACT_ADDRESS',
        compose(fields, language)
        {
            const subject = cleanLine(fields.subject);
            const message = cleanText(fields.message);
            if (!subject || subject.length > 120 || !message || message.length > 5000)
            {
                return null;
            }

            // The time keeps messages on the same topic from merging into one
            // conversation in the mailbox.
            const time = new Date().toISOString().slice(0, 16).replace('T', ' ');
            return {
                subject: '[Contact] ' + subject + ' · ' + time,
                text: message + '\n\n-- \nFrom: ' + fields.email + '\nPage language: ' + language
            };
        }
    },
    '/api/early-access':
    {
        page: '',
        id: 'research',
        recipient: 'EARLY_ACCESS_ADDRESS',
        compose(fields, language)
        {
            const version = cleanLine(fields.research_notice_version);
            if (!/^\d{4}-\d{2}-\d{2}(?:\.\d+)?$/.test(version))
            {
                return null;
            }

            // The subject reaches delivery logs, so it carries no address.
            const time = new Date().toISOString();
            return {
                subject: '[Early access] Signup ' + time,
                text: 'Email: ' + fields.email +
                    '\nConsent notice: ' + version +
                    '\nNotice language: ' + language +
                    '\nSigned up: ' + time
            };
        }
    }
};

function cleanLine(value)
{
    return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim() : '';
}

// Plain form posts send line breaks as CRLF, which the page's length limit
// counts as one character.
function cleanText(value)
{
    return typeof value === 'string'
        ? value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '').trim()
        : '';
}

async function readFields(request)
{
    if (Number(request.headers.get('Content-Length')) > maxBodyLength)
    {
        return null;
    }

    const body = await request.text();
    if (body.length > maxBodyLength)
    {
        return null;
    }

    const type = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    if (type === 'application/x-www-form-urlencoded')
    {
        return Object.fromEntries(new URLSearchParams(body));
    }

    if (type !== 'application/json')
    {
        return null;
    }

    try
    {
        const fields = JSON.parse(body);
        return fields && typeof fields === 'object' && !Array.isArray(fields) ? fields : null;
    }
    catch
    {
        return null;
    }
}

// Confirms the page's Turnstile token with Cloudflare; each token works once.
async function passesCheck(env, token, ip)
{
    if (typeof token !== 'string' || !token || token.length > 2048)
    {
        return false;
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip })
    });
    const result = await response.json();
    if (!result.success)
    {
        console.warn('Form check failed:', (result['error-codes'] || []).join(' '));
    }

    return result.success === true;
}

async function submit(request, env, form, fields, language)
{
    // Browsers always name the sending site on a POST; other sites cannot use the forms.
    if (request.headers.get('Origin') !== new URL(request.url).origin)
    {
        return 403;
    }

    if (!fields || fields.botcheck)
    {
        return 400;
    }

    const email = typeof fields.email === 'string' ? fields.email.trim() : '';
    if (email.length > 254 || !/^[^\s@<>()[\]\\,;:"\u0000-\u001f\u007f-\u009f]+@[^\s@<>()[\]\\,;:"\u0000-\u001f\u007f-\u009f]+\.[^\s@<>()[\]\\,;:"\u0000-\u001f\u007f-\u009f]+$/.test(email))
    {
        return 400;
    }

    const message = form.compose({ ...fields, email }, language);
    if (!message)
    {
        return 400;
    }

    const ip = request.headers.get('CF-Connecting-IP') || undefined;
    const { success } = await env.FORM_LIMIT.limit({ key: ip || 'unknown' });
    if (!success)
    {
        return 429;
    }

    try
    {
        if (!await passesCheck(env, fields.turnstile, ip))
        {
            return 403;
        }

        await env.EMAIL.send({ ...message, to: env[form.recipient], from: sender, replyTo: email });
        return 200;
    }
    catch (error)
    {
        // Error messages can quote addresses, so only the code is logged.
        console.error('Form email failed:', form.id, error.code || error.name);
        return 502;
    }
}

export default {
    async fetch(request, env)
    {
        const url = new URL(request.url);
        const form = Object.hasOwn(forms, url.pathname) ? forms[url.pathname] : null;
        if (!form)
        {
            return env.ASSETS.fetch(request);
        }

        if (request.method !== 'POST')
        {
            return new Response(null, { status: 405, headers: { Allow: 'POST' } });
        }

        const fields = await readFields(request);
        const locale = languages.find(({ id }) => id === fields?.language) || languages.find(({ id }) => id === defaultLanguage);
        const status = await submit(request, env, form, fields, locale.id);
        const headers = { 'Cache-Control': 'no-store' };
        if ((request.headers.get('Accept') || '').includes('application/json'))
        {
            return Response.json({ success: status === 200 }, { status, headers });
        }

        // The spam check needs the page's script, so a plain form post always
        // fails: return to the page and reveal its error message.
        return new Response(null, { status: 303, headers: { ...headers, Location: '/' + locale.prefix + form.page + '#' + form.id + '-error' } });
    }
};
