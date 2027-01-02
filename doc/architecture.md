# Landing architecture

## Status and scope

Architecture and prototype-alignment decisions approved on 2 December 2026,
as currently implemented: the landing is served from Cloudflare (see the
[deployment runbook](deployment-runbook.md)), localized static generation is
released, and the whole site uses the Art of Discovery design in a single
build.

The landing remains a static, framework-free, multi-page website for the
GeneoGraph prototype. The interactive prototype remains a separate static
application with its own releases, Rollup build and direct-file compatibility.

## Architecture decisions

| Concern | Landing target | Prototype alignment |
| --- | --- | --- |
| Source and output | `build/` + `src/` → `bin/` | Same source/artifact boundary |
| Build engine | Eleventy + Nunjucks | Prototype retains Rollup |
| Localization | Build-time i18next; generated runtime messages | Common i18next conventions; separate catalogs and runtime |
| Browser runtime | Semantic HTML, CSS, vanilla JS | No framework or unnecessary bundler |
| Content | JSON resources and curated Markdown | No CMS, database or external feed |
| Toolchain | Node.js, npm, ES-module build tooling | Common version and package conventions |
| CI/CD | GitHub Actions + Wrangler | Common build/validation approach; provider-specific deployment |
| Hosting | Cloudflare Workers Static Assets | Prototype stays on GitHub Pages |
| Review | Founder-led local testing and the `stage` branch preview | Independent release permissions |
| Production | Automatic validated deployment from `default` after cutover | Same release-ready default-branch principle |

The only server code is the production form Worker, `worker/index.js`
(approved 20 December 2026); every page stays static and the preview Worker is
asset-only. No other Worker script, server runtime, new paid service, analytics
or new data collection is implied. Do not introduce a shared
npm package or monorepo merely to align conventions.

## Source and build organization

The localized build uses these ownership boundaries:

```text
src/core/                    Palette, base styles, appearance and language scripts
src/shared/                  Header, footer, form and feature story code used on several pages
src/pages/<page>/            Each page's Nunjucks template, styles and scripts
src/templates/               Shared document layout and components
src/images/<group>/          Published images, grouped by where they appear
locales/                     i18next JSON resources, one file per language
build/languages.js           Supported language registry
build/links.json             External links: the demo, Ko-fi donation page and prototype licence pages
build/localization.js        Strict catalog checks and locale-bound translators
build/assets.js              Maps source files to their published paths
build/build.js               Eleventy build, asset allowlist and artifact checks
worker/index.js              Form Worker: emails form submissions
tests/landing/               Build, localization and interaction checks
project.inlang/               Fink (inlang) project settings for translators
bin/                         Generated, ignored deployment artifact
```

Eleventy renders shared Nunjucks templates using build-time i18next. The
browser receives first-party JavaScript, generated messages and, once a visitor
starts a live form, Cloudflare Turnstile, not i18next or
a browser framework. Form templates post to the form Worker only in
production builds; local-test builds render simulated forms (`data-simulated`,
no form address) that the same `forms.js` handles without sending, and the
build fails if either mode's form pages differ from that.

`worker/index.js` runs for `/api/contact`, `/api/early-access` and requests no
static file matches, which it returns to the static 404 page. It accepts only
posts from the site itself, repeats the page's field limits, allows five
submissions a minute per IP address, confirms the page's Cloudflare Turnstile
token, and emails the content through Cloudflare
Email Service from `website@geneograph.com` to the project's mailbox, with the
visitor as the reply address. It stores
nothing and logs only error codes. JavaScript receives a JSON result. The forms
need JavaScript for the spam check, which a `noscript` note says; a plain form
post always fails and returns to the page's error message by its anchor.
`forms.js` loads Turnstile from Cloudflare only when a visitor starts a live
form, and the widget stays hidden unless it needs them to confirm. Its public
site key is in `form-check.njk`; its secret is the Worker secret
`TURNSTILE_SECRET`. `wrangler.jsonc` limits the sender. The receiving addresses are the
Worker secrets `CONTACT_ADDRESS` and `EARLY_ACCESS_ADDRESS`; this repository is
public, so never commit them.
Runtime message data is generated from the same catalogs. A language suggestion
is optional and dismissible; explicit choice and dismissal are stored in the
current browser tab session where available and never cause automatic navigation.
Production deploys generated `bin/`. The former landing-only GitHub Pages
workflow is no longer part of the active deployment pipeline.

### Toolchain and commands

- Match prototype `.node-version` and `.nvmrc` (both `26.13` at review), subject
  to verified compatibility with Eleventy, Wrangler and CI. Keep both files
  synchronized. If an incompatible dependency requires a different supported
  version, document the reason and review the change before adoption.
- Use `package.json` with `"type": "module"`, exact dependency versions,
  committed `package-lock.json`, `npm ci` and the prototype's applicable
  `.npmrc` registry, cache and exact-save conventions. Use `.cjs` for explicitly
  CommonJS helpers where necessary. Keep build dependencies out of browser
  delivery unless a runtime need is established.
- Standardize `npm run build`, `npm run build:watch` and `npm run serve:bin`
  across the completed foundation. Make `npm test` execute meaningful checks;
  the prototype's placeholder test script is not a pattern to copy.
- Put build helpers in `build/`, pipeline-critical tools in `scripts/`, and
  reusable regression checks in domain-organized `tests/`. Use Node built-in
  assertions or test facilities. Avoid a new mandatory framework without a
  demonstrated need. Ignore generated output, `node_modules/`, `.npm/`,
  `.wrangler/` and disposable/local secret artifacts.
- Clean the output on full builds and prune stale files on watch rebuilds.
  Verify the generated artifact: local links/assets, locale completeness,
  no `node_modules` references or draft/private files, and
  no live form address in local-test output. Preserve applicable
  notices for distributed dependencies and assets.
  Build-time dependencies are not automatically distributed browser libraries.
- Eleventy, i18next and Nunjucks are build-only (MIT, MIT and BSD-2-Clause,
  respectively). A pinned npm override supplies ws 8.23.1 to the local tooling
  dependency graph to address its advisory; remove it after the upstream
  Wrangler/Miniflare pin is fixed and installation and local dev are rechecked.
- Match applicable GitHub Actions runner, Node setup, cache and validation
  conventions; verify current versions rather than copy old workflow pins.
  Build and validate before privileged deployment. Deploy the validated,
  immutable artifact, not an independently rebuilt source tree.

### Build identity and provenance

Follow the prototype's build identity convention: full Git revision, nearest
reachable semantic-version tag (`vMAJOR.MINOR.PATCH`) and commit distance
when such a tag exists. Reuse its selection algorithm where appropriate;
full Git history is required for tag-distance calculations. Missing tags are
valid and must not invent a version. Record build mode, artifact identity,
deployment identifier and revision for rollback and verification.
Public UI does not need to expose these operational details. Never embed
deployment credentials or private configuration in static assets.

## Localization and routing

Eleventy renders complete localized HTML using one i18next resolver and
explicit locale-bound translation functions, shared templates and semantic
keys. Avoid mutating global locale state across concurrent builds. Use a
registry for supported locale IDs, native language labels, directions and
routes. Keep website and prototype catalogs independent, sharing terminology,
key/namespace, fallback, pluralization and placeholder validation conventions.

English stays at `/`; every other language uses its prefix, such as `/ru/`. Use clean directory routes. The
founder confirmed legacy URL compatibility is not required, and the site
publishes no redirects. The prototype's Help and Settings → About links move
to `contact/` and `legal/` in
[prototype #765](https://github.com/geneograph-team/geneograph-prototype/issues/765).
A browser-language suggestion may be offered, but never override an explicitly
selected locale or localized URL. Generate canonical metadata, language
alternates and sitemap from the production origin; local-test output is not
published or indexed. Use generated locale-specific interactive
messages from the same catalogs rather than a second translation engine.
Validate missing/empty keys, plural categories, interpolation placeholders,
escaping and links without fallback masking missing content in any language. Each
translation lookup must exist in the requested locale. Routes, selector labels,
browser language support and SEO alternates derive from the registry; links and
asset paths are separate from translated content. An isolated test exercises an
RTL pseudo-locale through the entire build. The custom 404 pages use root-relative
assets and home links so nested missing URLs work under HTTP; viewing 404 files
directly via file:// cannot resolve those root-relative links.

Translators review and edit catalogs in [Fink](https://fink.inlang.com/), as in
the prototype. `project.inlang/settings.json` points the inlang i18next plugin
at `./locales/{locale}.json`, with English as the base language and the
same languages, in the same order, as `build/languages.js`; `npm test` fails if
they drift. Keep catalogs Fink-compatible: nested keys, plain `{{name}}`
placeholders without format options, no `$t()` nesting and no `_zero` plurals.
Keep each sentence whole: links inside it are named markers such as
`<privacy>privacy notice</privacy>`, rendered as escaped HTML by the `trLinks`
filter with the hrefs given in the template, and every translation must use
the same markers as English.
Fink commits go to a non-default branch and reach `default` through a pull
request; because the landing has no pull-request CI, run `npm test` on that
branch before merging. There is no runtime Fink or inlang dependency. A new
language is published only when its catalog is complete; until then it stays
on its branch.

To add a language:

1. Add an entry to `build/languages.js`: locale ID, native name, menu code
   (`shortName`, such as UA for `uk`), route prefix (`<id>/`), text direction,
   the prototype language for Try Demo links (`null`
   falls back to English while the prototype lacks it), whether the sample
   project badge shows, and `longHeadlines` (true when headline words run long,
   as in Russian, so the cover and About headlines use their compact sizing).
2. Add the same ID, in the same order, to `project.inlang/settings.json`.
3. Translate the full catalog `locales/<id>.json` in Fink on a branch, and add
   the pictures that carry words: the homepage and step captures and the two handwritten
   papers (see [design.md](design.md)).
   Keep keys, placeholders and link markers aligned with English, and use the
   language's CLDR plural categories.
4. Run `npm test`; routes, sitemap, hreflang, menus, 404 pages and the tests
   follow the registry. Then review the pages in the browser at desktop and
   mobile widths: glyph coverage, wrapping (especially the cover and About
   headlines), text direction, navigation anchors, screenshot descriptions,
   forms and nested 404 pages through `npm run serve:bin`.
5. Check the Try Demo handoff, and update the prototype's website links
   separately once the prototype supports the language.

The current prototype accepts `?lang=en`, `?lang=ru` and `?lang=uk`; a supported explicit
request takes priority and persists the selection before the parameter is
removed. Preserve this handoff in demo links. Do not rely on cross-origin
local storage to share language or appearance. Coordinate future i18next
conventions with the prototype's independent migration issue #555.

Curate development updates as repository Markdown with stable IDs, dates,
localized metadata/body and optional credited screenshots. Validate locale
coverage, draft exclusion and safe rendered markup. The future curated updates
content section below records the architecture direction; finalize the exact
schema and implement the parser and article routes under
[#34](https://github.com/geneograph-team/geneograph-landing/issues/34), which
owns the What's new page.

## Design foundation

The design foundation pins prototype palette v3.3.0 at commit
`9bfcb00e9f94423c618d385bfafd98a704375111`. Its JSON and CSS snapshots live
in `build/palette-source/`; `node scripts/sync-palette.js
--verify` checks source parity and generated CSS. The pinned source hashes are
`248f86c455d68d9c03423891c1e81e2d74002652135ee5857798a733c27adede`
(JSON) and `9290955c81c932c6436a8f5e80037a3ea28bfa3fc8fb0e2d5a1f66c704651fde`
(CSS). To update, review an approved prototype revision, replace both snapshots,
change the pinned revision in the sync script, run `--write` and verify all
roles and contrast. The unapproved #557 accent experiment remains excluded.

All published assets live in `src/` and are listed in the single allowlist `build/assets-manifest.json`; `build/assets.js` publishes page, core, shared and image files under `/assets/` (for example `src/pages/home/home.css` at `/assets/home/home.css`), and each page loads only its own styles and scripts. The site ships no web fonts; it uses Georgia and system-ui (see [design.md](design.md#typography-and-components)). The local-only EN/RU
showcases use the same semantic roles and controls and are excluded from
production output, public navigation and sitemap. No new
hosting or analytics is involved.

Appearance preferences are separate from locale. The early local script applies
System/Light/Dark; motion follows the operating system without a stored manual
preference. With no script or unavailable storage, System appearance applies. The prototype
uses its own origin-local preference and has no supported theme URL handoff;
locale handoff remains supported. Product capture conventions are in
[design.md](design.md#homepage-implementation).

## Design synchronization

Share semantic design roles and product terminology, not a runtime asset
dependency. The prototype's `src/core/palette/geneograph-v3.json` and matching
CSS both identify v3.3.0 at the reviewed revision. Verify their current
version and approval status before design implementation; pin the source
commit/version and validate the local role mapping. Keep website editorial
colors separate from product UI/status semantics. Prototype issue #557 is an
experimental accent proposal, not production palette approval.

## Deployment and rollout boundaries

Use founder-led local review and short-lived branches. Local-test output must not submit forms or contain live endpoints or keys; use a local HTTP server or Wrangler dev for routing checks. The founder approved one public, non-indexed preview on 4 December 2026 and, on 11 December 2026, turned it into a stage preview deployed from the `stage` branch. It reuses the local-test build; simulated forms, no live submission endpoint or key, and the existing `X-Robots-Tag: noindex, nofollow` header remain intact. No additional build mode, per-branch previews or privileged PR deployments.

Production deployment is a push to `default`, followed by GitHub Actions validation, an immutable artifact and Wrangler deployment through the `cloudflare-production` environment. A manual dispatch on `default` retries the same flow. Serialize workflow runs, reject stale revisions before upload and check again afterward. The deploy job consumes the build's immutable artifact by ID and checks digest and Git revision. After a successful deployment it publishes the same `landing.tar`, its SHA-256 and `build-info.json` as a GitHub Release tagged `deploy-<run id>-<attempt>`; releases do not expire, unlike workflow artifacts and Worker versions. Only the deploy job has write access, and only for that. `workers.dev` and version URLs stay disabled. The apex custom domain is managed in Cloudflare independently of the workflow; omit `route` and `routes` rather than manage the binding through Wrangler. The environment and API token must be restricted to the intended Worker and `default`; do not store credentials in source or logs. Recover using the retained known-good Worker version or verified release archive. The old landing Pages workflow can be restored from Git history only as an explicitly authorized disaster-recovery measure. See [the deployment runbook](deployment-runbook.md).

The stage preview has an independent workflow (`deploy-stage.yml`, triggered by pushes to `stage` or a manual dispatch on `stage`), immutable artifact, `cloudflare-preview` GitHub environment, and separate `geneograph-preview` Worker using `wrangler.preview.jsonc`. It builds `npm run build:local` after the existing test suite and rejects stale `stage` revisions. Its deployment cannot target `geneograph-landing`; both alternative Worker URLs stay disabled. The `preview.geneograph.com` custom domain is attached separately after the first successful upload. Production configuration remains unchanged. Set up preview credentials independently; do not broaden or reuse the production token. The same noindex local-test canonical/sitemap behavior is retained; no additional indexing or access infrastructure. See the runbook for activation and verification.

Production and local-test are the only build modes; both render the same pages and differ only in live form configuration, `noindex` headers and local-only showcases. Clean output on each build and exclude unpublished files. Release QA for the current site was accepted by the founder on 11 December 2026 ([#22](https://github.com/geneograph-team/geneograph-landing/issues/22)). Permanent retention is implemented through those releases; it is confirmed once the first production deployment after the change has published one.

## Documentation ownership and verification

Follow the prototype's single-authoritative-home principle.

| Document | Owns |
| --- | --- |
| [README.md](../README.md) | Public project introduction, links and license |
| [development.md](development.md) | Running, building, scripts, project layout and documentation index |
| [AGENTS.md](../AGENTS.md) | Agent permissions, engineering and verification rules |
| This document | Approved architecture, durable toolchain and cross-repository conventions |
| [product.md](product.md) | Product positioning and capability boundaries |
| [design.md](design.md) and `.impeccable/design.json` | Design guidance and machine-readable tokens |
| `compliance.md` (private, not in the repository) | Licensing and privacy position and compliance rules |
| [Deployment runbook](deployment-runbook.md) | Routine deployment, credentials, rollback and the stage preview |
| [Git branching model](git-branching-model.md) and [commit style](git-commit-style.md) | Branch policy for local commits and cloud agent PRs, required repository settings, commit conventions (not agent Git permissions, owned by AGENTS.md) |
| `tests/README.md` (once introduced) | Test ownership and commands |
| GitHub issues | Scoped implementation tasks, acceptance and progress |

Maintain the current implementation truth separately from approved target
decisions. Update affected documentation with the change; keep issue bodies
focused, link to durable requirements rather than repeating them, and do not
mark unverified tests or planned behavior as complete.

When documentation changes, review changed relative links and heading anchors
against the current tree. As in the prototype, `.markdownlint-cli2.yaml` and
`.markdownlint.yaml` hold an optional Markdown lint configuration: with
markdownlint-cli2 installed separately, run `markdownlint-cli2 "**/*.md"` from
the repository root, or pass the changed paths. It is not an npm dependency,
npm script or CI check; report its findings separately and do not treat an
unrun lint as passing.

## References

The prototype was reviewed at
[`98781e7`](https://github.com/geneograph-team/geneograph-prototype/tree/98781e7517d1e86081af89db9bdb00e4b1d71906):
its `AGENTS.md`, `package.json`, version files, `.npmrc`,
`rollup.config.js`, deployment workflow, localization validation and runtime,
build identity script, palette sources, tests README and documentation
architecture.

- [Programme #8](https://github.com/geneograph-team/geneograph-landing/issues/8)
- [Design system #10](https://github.com/geneograph-team/geneograph-landing/issues/10)
- [Static localization #11](https://github.com/geneograph-team/geneograph-landing/issues/11)
- [Content scope #12](https://github.com/geneograph-team/geneograph-landing/issues/12) (closed)
- [Hosting migration #21](https://github.com/geneograph-team/geneograph-landing/issues/21)
- [Controlled relaunch #22](https://github.com/geneograph-team/geneograph-landing/issues/22) (closed)
- [What's new #34](https://github.com/geneograph-team/geneograph-landing/issues/34)
- [Maintenance plan #86](https://github.com/geneograph-team/geneograph-landing/issues/86)
- [Prototype localization #555](https://github.com/geneograph-team/geneograph-prototype/issues/555)
- [Prototype palette experiment #557](https://github.com/geneograph-team/geneograph-prototype/issues/557)

## Future curated updates content

When the updates page is separately implemented, use one stable entry ID and
ISO date per update, an explicit draft flag, and matching title, summary
and Markdown body in every published language. Optional screenshots require a source and credit. Reserve
`/updates/<id>/` and its prefixed copies, such as `/ru/updates/<id>/`, for
published entries. Use a
pinned Markdown parser such as markdown-it with raw HTML disabled and permit
only safe link protocols; validate IDs, dates, draft exclusion and every locale
before publication. The parser, page and content are not part of this change.
