# GeneoGraph Landing

## Architecture

The English/Russian landing is a plain static site hosted at
[geneograph.com](https://geneograph.com/) on Cloudflare Workers Static Assets.

[Approved architecture and migration plan](doc/architecture.md) describes the
staged Cloudflare Workers, Eleventy and i18next foundation and conventions
aligned with the prototype. The static build and custom-domain cutover are complete; hosted previews have been retired and localization remains planned.
See [product positioning](PRODUCT.md), [design guidance](DESIGN.md) and
[agent guidelines](AGENTS.md) for their respective responsibilities.

## Local build

Use Node 26.13 and run `npm ci`. Run `npm run build:local`, then open `bin/index.html` for non-submitting visual review. Use `npx wrangler dev --local` for production-equivalent routing and headers. A test email ending in `@example.invalid` exercises the mock error state. `npm test` checks production parity, local form isolation, local links and build identity. `npm run build` produces the production artifact with live form configuration; do not submit real forms without separate authorization.

Pushes to `default` validate and deploy the immutable production artifact through `cloudflare-production`; a manual dispatch from `default` retries deployment. Cloudflare is the sole routine landing deployment pipeline. The former GitHub Pages workflow has been removed; keep the version and archived artifact as the primary recovery path. See the [deployment and rollback runbook](doc/cloudflare-cutover-draft.md) for operational instructions, evidence and remaining migration checks.

## License

First-party website software remains licensed under GNU GPL 3; see
[LICENSE.txt](LICENSE.txt). Third-party components and assets retain their
applicable terms; this does not alter existing grants or confer rights in
third-party material.

The deployed site exposes [licenses and credits](src/legal.html#licenses)
and the [GPL text](src/LICENSE.txt). Manrope is distributed under the
[SIL Open Font License 1.1](src/fonts/OFL.txt).
Keep the deployed GPL text byte-identical to the root license.
See [compliance review and outstanding confirmations](COMPLIANCE.md).
