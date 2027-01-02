# Development

How to run, build and change the GeneoGraph website. The public introduction
is in the [README](../README.md); working rules are in [AGENTS.md](../AGENTS.md).

The site is static: Eleventy and Nunjucks templates with build-time i18next
generate plain HTML, CSS and vanilla JavaScript, served by Cloudflare Workers
Static Assets. There is no client-side framework; the only server code is
the form Worker in `worker/`.

## Quick start

Requires Node 26.13 (see `.nvmrc`).

```sh
npm ci                 # install the pinned build tools
npm run build:local    # build the local-test site into bin/
npm run serve:bin      # serve bin/ at http://127.0.0.1:8787/
```

Local-test output never submits forms: they show simulated results, and an
email ending in `@example.invalid` shows the error state. It also includes a
design-system showcase at `/design-system/` and under each language prefix, such
as `/ru/design-system/`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run build:local` | Local-test build: simulated forms, `noindex` headers and the design-system showcase |
| `npm run build:watch` | Rebuild the local-test site on source changes |
| `npm run serve:bin` | Serve `bin/` locally with Wrangler, including clean routes and 404 pages |
| `npm test` | Build both modes and run the regression checks in `tests/landing/` |
| `npm run build` | Production build with the live form configuration. CI deploys it; never publish it manually |

## Project layout

```text
src/
  core/             Palette, base styles, appearance and language scripts
  shared/           Header, footer, forms and feature stories used on several pages
  pages/<page>/     Each page's template with its own styles and scripts
  templates/        Shared document layout and components
  images/<group>/   Images grouped by where they appear
locales/            One translation catalog per language (en.json, ru.json, uk.json)
build/
  languages.js      Language registry: IDs, names, route prefixes, direction
  navigation.js     Header and footer destinations
  links.json        External links: the demo, Ko-fi donation page and prototype licence pages
  assets-manifest.json  Allowlist of every file published from src/
  assets.js         Where each source file is published (mostly /assets/)
  build.js          Rendering, validation and output for both build modes
worker/             Form Worker that emails form submissions
scripts/            Build identity and palette sync tools
tests/landing/      Regression checks run by npm test
doc/                Architecture, deployment and Git conventions
project.inlang/     Fink translation project settings
```

`bin/` is generated output and is not committed.

## Build modes

Both modes render the same pages: Home, About, Getting started, Help, the three
feature stories (charts, organizing research and AI agents), Contact,
Legal and 404, in every published language. English lives at `/`, other
languages under their prefix, such as `/ru/` and `/uk/`.

| | Production | Local-test |
| --- | --- | --- |
| Forms | Submit to the form Worker | Simulated, never submit |
| Search indexing | Allowed | Blocked with `noindex` headers |
| Design-system showcase | Excluded | Included |
| Deployed to | geneograph.com | The stage preview |

The build fails on missing translations, mismatched link markers, files not in
the asset allowlist and other inconsistencies, and leaves no partial output.

## Translations

Text lives in `locales/<language>.json` and is rendered with the `tr`
filter. Sentences stay whole: links inside a sentence are named markers, for
example `Read our <privacy>privacy notice</privacy>.`, rendered with the
`trLinks` filter. Every catalog must be complete before its language is
published.

Translators edit the catalogs in [Fink](https://fink.inlang.com/) on a
separate branch. To add a language, follow the checklist in
[architecture.md](architecture.md#localization-and-routing).

## Deployment

- A push to `default` validates the site and deploys the production build to
  geneograph.com.
- A push to `stage` deploys the local-test build to the stage preview, for
  reviewing changes before they reach `default`.

Branching and commits follow the [branching model](git-branching-model.md)
and [commit style](git-commit-style.md). Operations and rollback are in
the [deployment runbook](deployment-runbook.md).

## Documentation

| Document | Covers |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | Working rules for contributors and AI agents |
| [product.md](product.md) | Product positioning and content |
| [design.md](design.md) | Design system, styling and accessibility |
| [architecture.md](architecture.md) | Build, localization and hosting architecture |
| [deployment-runbook.md](deployment-runbook.md) | Deployment, stage preview and rollback |
