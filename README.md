# GeneoGraph Landing

## Architecture

The English/Russian landing is a plain static site hosted at
[geneograph.com](https://geneograph.com/) on Cloudflare Workers Static Assets.

[Approved architecture and migration plan](doc/architecture.md) describes the
staged Cloudflare Workers, Eleventy and i18next foundation and conventions
aligned with the prototype. The Cloudflare cutover is complete. Shared Nunjucks layouts and i18next catalogs generate the English and Russian pages with Eleventy in the Art of Discovery design. A stage preview at `preview.geneograph.com` is deployed from the `stage` branch.
See [product positioning](PRODUCT.md), [design guidance](DESIGN.md) and
[agent guidelines](AGENTS.md) for their respective responsibilities.
Branch and commit conventions are in the [branching model](doc/git-branching-model.md)
and [commit style](doc/git-commit-style.md).

## Local build

Use Node 26.13 and run `npm ci`. Run `npm run build:local` and open
`bin/index.html` for direct-file review; forms show mock results and never
submit data. An email ending in `@example.invalid` exercises the mock error.
Run `npm run serve:bin` after the local build to test clean routes at
http://127.0.0.1:8787, or use `npm run build:watch` to rebuild local output
on source changes. The watcher cleans the artifact on every rebuild.

The local build includes a non-submitting design-system showcase at
`http://127.0.0.1:8787/design-system/` and
`http://127.0.0.1:8787/ru/design-system/`. The showcase is excluded from all
production artifacts. Review palette provenance, typography,
appearance controls and product captures in [DESIGN.md](DESIGN.md).

Production and local-test builds render the same pages: Home, About, Getting
started, Help, Contact and Legal in both languages. Production builds contain
live form configuration and must not be published manually. Published assets
live in `src/` and are listed in `build/assets-manifest.json`; page styles,
scripts and images in `src/assets/` publish under `/assets/`.

`npm test` checks catalog completeness and plurals, generated pages,
local links and stylesheet asset references, licensing, language preference,
pseudo-locale expansion, form isolation, build identity, the palette and font
coverage, and the header, homepage and About interaction scripts. Tests guard
behavior, accessibility and JS/CSS contracts rather than exact visual values,
which are reviewed in the browser. `npm run build` generates production output with
the live form configuration. Deploy local-test output only to the stage preview Worker, never to production. Templates
live in `build/pages/`; English and Russian messages are in one catalog per language in
`build/locales/`, used through the `tr` filter; static assets are in `src/`. The authoritative language registry is
`build/languages.js`; link and asset paths are in `build/links.json`.
Use concise camelCase keys grouped by page and component (for example, `legal.rights.accessAndCorrection`); update both catalogs and make structural changes in shared
templates. Generated interactive messages come from the same catalogs. Narrow
redirects preserve the prototype's current legal and Help links until its
separately coordinated update. Other former URLs are not supported.

Pushes to `default` validate and deploy the immutable production artifact through `cloudflare-production`; a manual dispatch from `default` retries deployment. Pushes to the `stage` branch build local-test output, retaining simulated forms and noindex headers, and deploy it to the stage preview through `cloudflare-preview`; use it to review changes before they reach `default`. Cloudflare is the sole routine landing deployment provider. The former GitHub Pages workflow has been removed; keep the version and archived artifact as the primary recovery path. See the [deployment and rollback runbook](doc/deployment-runbook.md) for operational instructions; the finished migration from GitHub Pages is recorded in the [cutover history](doc/cloudflare-cutover-history.md).

## Adding a language

1. Add the canonical locale ID, native name, route prefix and `ltr` or `rtl`
   direction to `build/languages.js`. The English default uses the root;
   other locales use their lowercased ID as the first URL segment.
2. Add a complete catalog to `build/locales/<id>.json`. Keep semantic keys and interpolation
   placeholders aligned. Use the locale's CLDR categories for plural keys.
3. Set `demoLanguage` to a verified prototype language code, or `null` to use
   the default prototype language. The prototype maintains its own language
   settings and can use partial catalogs. The landing requires complete catalogs
   for every published locale.
4. Run `npm test` and `npm run build:local`. Review the generated locale in a
   browser for glyph coverage, text wrapping and direction, navigation and
   equivalent anchors, screenshot descriptions, forms, and nested 404s through
   the local hosting configuration. Verify the demo handoff and coordinate the
   prototype's website links separately when it supports the new language.

The expanded RTL fixture and extra French build fixture test build integration.
A new language still needs genuine reviewed translations and browser checks.

## License

First-party website software remains licensed under GNU GPL 3; see
[LICENSE.txt](LICENSE.txt). Third-party components and assets retain their
applicable terms; this does not alter existing grants or confer rights in
third-party material.

The deployed site exposes licenses and credits on the generated `/legal/#licenses` page
and the [GPL text](src/LICENSE.txt). Manrope is distributed under the
[SIL Open Font License 1.1](src/fonts/OFL.txt).
Keep the deployed GPL text byte-identical to the root license.
See [compliance review and outstanding confirmations](COMPLIANCE.md).
