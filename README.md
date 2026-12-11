# GeneoGraph website

Source for [geneograph.com](https://geneograph.com/), the website of
GeneoGraph, a visual workspace for genealogy research. The site introduces the
product in English and Russian and links to the
[interactive demo](https://geneograph-team.github.io/geneograph-prototype/).

It is a static multi-page site: Eleventy and Nunjucks templates with
build-time i18next generate plain HTML, CSS and vanilla JavaScript, served by
Cloudflare Workers Static Assets. There is no client-side framework or server
runtime.

This repository is proprietary; see [License](#license).

## Quick start

Requires Node 26.13 (see `.nvmrc`).

```sh
npm ci                 # install the pinned build tools
npm run build:local    # build the local-test site into bin/
npm run serve:bin      # serve bin/ at http://127.0.0.1:8787/
```

Local-test output never submits forms: they show simulated results, and an
email ending in `@example.invalid` shows the error state. It also includes a
design-system showcase at `/design-system/` and `/ru/design-system/`.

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
build/
  pages/            Nunjucks page templates, layout and shared components
  locales/          One translation catalog per language (en.json, ru.json)
  languages.js      Language registry: IDs, names, route prefixes, direction
  navigation.js     Header and footer destinations
  links.json        Non-translated links and asset paths
  assets-manifest.json  Allowlist of every file published from src/
  build.js          Rendering, validation and output for both build modes
src/
  assets/           Page styles, scripts and images, published under /assets/
  ResearchGroup.js  Form submission script
  Language.js       Language links and suggestion
scripts/            Build identity and palette sync tools
tests/landing/      Regression checks run by npm test
doc/                Architecture, deployment and Git conventions
project.inlang/     Fink translation project settings
```

`bin/` is generated output and is not committed.

## Build modes

Both modes render the same pages: Home, About, Getting started, Help, Contact,
Legal and 404, in every published language. English lives at `/`, other
languages under their prefix, such as `/ru/`.

| | Production | Local-test |
| --- | --- | --- |
| Forms | Submit to the live form service | Simulated, never submit |
| Search indexing | Allowed | Blocked with `noindex` headers |
| Design-system showcase | Excluded | Included |
| Deployed to | geneograph.com | The stage preview |

The build fails on missing translations, mismatched link markers, files not in
the asset allowlist and other inconsistencies, and leaves no partial output.

## Translations

Text lives in `build/locales/<language>.json` and is rendered with the `tr`
filter. Sentences stay whole: links inside a sentence are named markers, for
example `Read our <privacy>privacy notice</privacy>.`, rendered with the
`trLinks` filter. Every catalog must be complete before its language is
published.

Translators edit the catalogs in [Fink](https://fink.inlang.com/) on a
separate branch. To add a language, follow the checklist in
[doc/architecture.md](doc/architecture.md#localization-and-routing).

## Deployment

- A push to `default` validates the site and deploys the production build to
  geneograph.com.
- A push to `stage` deploys the local-test build to the stage preview, for
  reviewing changes before they reach `default`.

Branching and commits follow the [branching model](doc/git-branching-model.md)
and [commit style](doc/git-commit-style.md). Operations and rollback are in
the [deployment runbook](doc/deployment-runbook.md).

## Documentation

| Document | Covers |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Working rules for contributors and AI agents |
| [PRODUCT.md](PRODUCT.md) | Product positioning and content |
| [DESIGN.md](DESIGN.md) | Design system, styling and accessibility |
| [doc/architecture.md](doc/architecture.md) | Build, localization and hosting architecture |
| [doc/deployment-runbook.md](doc/deployment-runbook.md) | Deployment, stage preview and rollback |
| [COMPLIANCE.md](COMPLIANCE.md) | Licensing and privacy record |

## License

Copyright © 2026 The GeneoGraph authors. All rights reserved. This repository
is not open source; see [LICENSE.txt](LICENSE.txt). Third-party material keeps
its own terms, listed on the website's Legal page. The interactive demo is a
separate project under GPL-3.0.
