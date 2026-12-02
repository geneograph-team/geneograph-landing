# GeneoGraph Landing

## Architecture

The current English/Russian landing is a plain static site deployed through
GitHub Pages. Open `src/index.html` locally for the existing site.

[Approved architecture and migration plan](doc/architecture.md) describes the
staged Cloudflare Workers, Eleventy and i18next foundation and conventions
aligned with the prototype. The initial static build is in progress; hosted previews have been retired and localization and production cutover remain planned.
See [product positioning](PRODUCT.md), [design guidance](DESIGN.md) and
[agent guidelines](AGENTS.md) for their respective responsibilities.

## Local build

Use Node 26.13 and run `npm ci`. Run `npm run build:local`, then open `bin/index.html` for non-submitting visual review. Use `npx wrangler dev --local` for production-equivalent routing and headers. A test email ending in `@example.invalid` exercises the mock error state. `npm test` checks production parity, local form isolation, local links and build identity. `npm run build` produces the production artifact with live form configuration; do not submit real forms without separate authorization.

The existing GitHub Pages workflow still deploys `src/` independently. The landing validation workflow passed on commit `e265a01`. Pushes to `default` build, test and retain an artifact only. The same workflow has a manual initial deployment path through `cloudflare-production`, requiring separate founder authorization and explicit selection of its deployment input. The first Worker deployment and domain cutover remain pending; automatic Cloudflare deployment is not enabled. See [the cutover draft](doc/cloudflare-cutover-draft.md) for cutover preparation and outstanding steps.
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
