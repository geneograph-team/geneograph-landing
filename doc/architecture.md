# Landing architecture

## Status and scope

Approved architecture and prototype-alignment decisions, 2 December 2026.
The hosting foundation is implemented and the founder verified the public
Cloudflare landing after the custom-domain cutover. The first automatic
Cloudflare deployment was verified and the old landing Pages workflow is retired.
Localized static generation (#11) is implemented and released. On 3 December
2026 the founder confirmed browser QA passed and approved acceptance. The
[validation and deployment run](https://github.com/geneograph-team/geneograph-landing/actions/runs/47101781647)
for revision `e52ef5f` completed successfully. The redesign remains target
architecture; its public relaunch requires separate authorization.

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
| Review | Founder-led local testing and separate hosted redesign preview | Independent release permissions |
| Production | Automatic validated deployment from `default` after cutover | Same release-ready default-branch principle |

Use asset-only Workers; no application Worker script, server runtime, new paid
service, analytics or new data collection is implied. Do not introduce a shared
npm package or monorepo merely to align conventions.

## Source and build organization

The localized build uses these ownership boundaries:

```text
src/                         Static assets, styles and first-party browser scripts
build/pages/                 Nunjucks pages and shared document layout
build/locales/               EN/RU i18next JSON resources
build/languages.js           Supported language registry
build/links.json             Nontranslated links and asset paths
build/localization.js        Strict catalog checks and locale-bound translators
build/build.js               Eleventy build, asset allowlist and artifact checks
tests/landing/               Build, localization and interaction checks
bin/                         Generated, ignored deployment artifact
```

Eleventy renders shared Nunjucks templates using build-time i18next. The
browser receives first-party JavaScript and generated messages, not i18next or
a browser framework. Form configuration is stripped from local-test artifacts;
the production build retains the existing Web3Forms and consent behavior.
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
  no live form endpoint or key in local-test output. Preserve byte-identical
  GPL text and applicable notices for distributed dependencies and assets.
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

English stays at `/`, Russian at `/ru/`. Use clean directory routes. The
founder confirmed general legacy URL compatibility is not required. Four
specific redirects retain the prototype's current EN/RU legal and Help contact
links during rollout: `/legal.html` and `/ru/legal.html` lead to their
respective Legal pages, and the equivalent contact paths lead to Contact.
Fragments are retained by the browser. Coordinate a separate prototype change:
update `src/core/app-shell.js` Settings → About and Help links to `legal/`
and `contact/`, and update the prototype README's shared notice links.
Remove the temporary redirects only after the updated prototype is deployed and
all dependent links are verified. No prototype source is changed here. A
browser-language suggestion may be offered, but never override an explicitly
selected locale or localized URL. Generate canonical metadata, language
alternates and sitemap from the production origin; local-test output is not
published or indexed. Use generated locale-specific interactive
messages from the same catalogs rather than a second translation engine.
Validate missing/empty keys, plural categories, interpolation placeholders,
escaping and links without fallback masking missing EN/RU content. Each
translation lookup must exist in the requested locale. Routes, selector labels,
browser language support and SEO alternates derive from the registry; links and
asset paths are separate from translated content. An isolated test exercises an
RTL pseudo-locale through the entire build. The custom 404 pages use root-relative
assets and home links so nested missing URLs work under HTTP; viewing 404 files
directly via file:// cannot resolve those root-relative links.

The current prototype accepts `?lang=en` and `?lang=ru`; a supported explicit
request takes priority and persists the selection before the parameter is
removed. Preserve this handoff in demo links. Do not rely on cross-origin
local storage to share language or appearance. Coordinate future i18next
conventions with the prototype's independent migration issue #555.

Curate development updates as repository Markdown with stable IDs, dates,
localized metadata/body and optional credited screenshots. Validate locale
coverage, draft exclusion and safe rendered markup. The future curated updates
content section below records the architecture direction; finalize the exact
schema and implement the parser and article routes under #12. The first-release
page scope is owned by landing issue #12.

## Redesign foundation (#10)

The local redesign foundation pins prototype palette v3.3.0 at commit
`9bfcb00e9f94423c618d385bfafd98a704375111`. Its JSON and CSS snapshots live
in `build/redesign/palette-source/`; `node scripts/sync-redesign-palette.js
--verify` checks source parity and generated CSS. The pinned source hashes are
`248f86c455d68d9c03423891c1e81e2d74002652135ee5857798a733c27adede`
(JSON) and `9290955c81c932c6436a8f5e80037a3ea28bfa3fc8fb0e2d5a1f66c704651fde`
(CSS). To update, review an approved prototype revision, replace both snapshots,
change the pinned revision in the sync script, run `--write` and verify all
roles and contrast. The unapproved #557 accent experiment remains excluded.

Redesign assets use the existing explicit allowlist. EB Garamond variable
roman and italic are locally hosted from Google Fonts revision
`f8c1d3d6cc75e30d77130bdcbfbff27e3b6233fe`, with SIL OFL 1.1 notice.
Manrope and its existing OFL notice remain unchanged. The local-only EN/RU
showcases use the same semantic roles and controls and are excluded from both
production editions, legacy output, public navigation and sitemap. No new
hosting or analytics is involved.

Appearance preferences are separate from locale. The early local script applies
System/Light/Dark; motion follows the operating system without a stored manual
preference. With no script or unavailable storage, System appearance applies. The prototype
uses its own origin-local preference and has no supported theme URL handoff;
locale handoff remains supported. Product capture conventions are in
[DESIGN.md](../DESIGN.md#homepage-concept-implementation).

## Design synchronization

Share semantic design roles and product terminology, not a runtime asset
dependency. The prototype's `src/core/palette/geneograph-v3.json` and matching
CSS both identify v3.3.0 at the reviewed revision. Verify their current
version and approval status before design implementation; pin the source
commit/version and validate the local role mapping. Keep website editorial
colors separate from product UI/status semantics. Prototype issue #557 is an
experimental accent proposal, not production palette approval.
DESIGN.md and its sidecar distinguish the implemented redesign foundation from the still-public legacy edition.

## Deployment and rollout boundaries

Use founder-led local review and short-lived branches. Local-test output must not submit forms or contain live endpoints or keys; use a local HTTP server or Wrangler dev for routing checks. The founder approved one public, non-indexed redesign preview on 4 December 2026. Reuse the existing local-test redesign build; simulated forms, no live submission endpoint or key, and the existing `X-Robots-Tag: noindex, nofollow` header remain intact. No additional build mode, branch previews or privileged PR deployments. The preview is not the public relaunch. Historical feasibility evidence is in [the superseded investigation](historical-preview-investigation.md).

Production deployment is a push to `default`, followed by GitHub Actions validation, an immutable artifact and Wrangler deployment through the `cloudflare-production` environment. A manual dispatch on `default` retries the same flow. Serialize workflow runs, reject stale revisions before upload and check again afterward. The deploy job consumes the build's immutable artifact by ID and checks digest and Git revision. `workers.dev` and version URLs stay disabled. The apex custom domain is managed in Cloudflare independently of the workflow; omit `route` and `routes` rather than manage the binding through Wrangler. The environment and API token must be restricted to the intended Worker and `default`; do not store credentials in source or logs. Recover using the retained known-good Worker version or verified release archive. The old landing Pages workflow can be restored from Git history only as an explicitly authorized disaster-recovery measure. See [the deployment runbook](cloudflare-cutover-draft.md).

The preview has an independent workflow, immutable artifact, `cloudflare-preview` GitHub environment, and separate `geneograph-preview` Worker using `wrangler.preview.jsonc`. It builds `npm run build:local -- redesign` after the existing test suite. Its deployment cannot target `geneograph-landing`; both alternative Worker URLs stay disabled. The `preview.geneograph.com` custom domain is attached separately after the first successful upload. Production configuration and the legacy edition remain unchanged. Set up preview credentials independently; do not broaden or reuse the production token. The same noindex local-test canonical/sitemap behavior is retained; no additional indexing or access infrastructure. See the runbook for activation and verification.

1. Hosting migration (#21): verify unchanged output locally, inventory DNS and domain configuration, prepare an artifact and rollback plan, and obtain separate approval for production activation and cutover.
2. Localization foundation (#11): introduce Eleventy, Nunjucks and i18next without redesigning the public site.
3. Design system and content (#10, #12–#20): implement approved design and page scope in focused changes.
4. Integration and relaunch (#22): keep legacy public output until a separately approved build-time content switch. Local-test versus production and legacy versus redesign are independent build choices. `build/site-edition.js` selects the checked-in production edition (legacy until relaunch approval); local build/watch default to redesign, with an explicit legacy override. Nunjucks receives `siteEdition` for conditional content, and `build/redesign/assets-manifest.json` exclusively allowlists redesign assets copied into `bin/redesign/`. The editions initially share the existing pages. Future routes and runtime messages must be edition-aware before adding redesign-only content. Both editions are checked in production and local-test modes; clean output on each build and exclude unpublished files.

The Cloudflare zone, intended Worker deployment, DNS preservation and domain binding were verified through Cloudflare; the founder confirmed live page checks. The first automatic deployment passed with the expected domain binding. Permanent artifact retention, controlled live form checks, hosting disclosure review and rollback rehearsal remain outstanding until separately recorded. Do not claim these checks passed until evidence exists.
## Documentation ownership and verification

Follow the prototype's single-authoritative-home principle.

| Document | Owns |
| --- | --- |
| [README.md](../README.md) | Repository introduction, run instructions and navigation |
| [AGENTS.md](../AGENTS.md) | Agent permissions, engineering and verification rules |
| This document | Approved architecture, durable toolchain and cross-repository conventions |
| [PRODUCT.md](../PRODUCT.md) | Product positioning and capability boundaries |
| [DESIGN.md](../DESIGN.md) and `.impeccable/design.json` | Design guidance and machine-readable tokens |
| [COMPLIANCE.md](../COMPLIANCE.md) | License and compliance review |
| [Git branching model](git-branching-model.md) and [commit style](git-commit-style.md) | Branch policy for local commits and cloud agent PRs, required repository settings, commit conventions (not agent Git permissions, owned by AGENTS.md) |
| `tests/README.md` (once introduced) | Test ownership and commands |
| GitHub issues | Scoped implementation tasks, acceptance and progress |

Maintain the current implementation truth separately from approved target
decisions. Update affected documentation with the change; keep issue bodies
focused, link to durable requirements rather than repeating them, and do not
mark unverified tests or planned behavior as complete.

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
- [Content scope #12](https://github.com/geneograph-team/geneograph-landing/issues/12)
- [Hosting migration #21](https://github.com/geneograph-team/geneograph-landing/issues/21)
- [Controlled relaunch #22](https://github.com/geneograph-team/geneograph-landing/issues/22)
- [Prototype localization #555](https://github.com/geneograph-team/geneograph-prototype/issues/555)
- [Prototype palette experiment #557](https://github.com/geneograph-team/geneograph-prototype/issues/557)

## Future curated updates content

When the updates page is separately implemented, use one stable entry ID and
ISO date per update, an explicit draft flag, and matching EN/RU title, summary
and Markdown body. Optional screenshots require a source and credit. Reserve
`/updates/<id>/` and `/ru/updates/<id>/` for published entries. Use a
pinned Markdown parser such as markdown-it with raw HTML disabled and permit
only safe link protocols; validate IDs, dates, draft exclusion and both locales
before publication. The parser, page and content are not part of this change.
