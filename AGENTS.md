# AGENTS.md

Guidelines for AI agents working on the GeneoGraph landing repository.

## Project Overview

GeneoGraph landing is a static multi-page site (English + Russian) for the GeneoGraph genealogy research workspace. It uses Node/npm build tooling and plain HTML, CSS and vanilla JavaScript. The public landing uses Cloudflare Workers Static Assets and the local build produces `bin/`. The primary conversion is the "Try Demo" CTA pointing to `https://geneograph-team.github.io/geneograph-prototype/`.

The founder approved the static build and hosting migration; see [doc/architecture.md](doc/architecture.md). Eleventy, Nunjucks and build-time i18next generate the localized landing. The visual redesign remains separate work.

Before making content or design changes, read:

- `doc/architecture.md` — approved target architecture, toolchain alignment, rollout boundaries and documentation ownership.
- `PRODUCT.md` — product positioning, audience, capabilities and constraints, brand commitments.
- `DESIGN.md` — design system: colors, typography, layout, components, do's and don'ts.
- `.impeccable/design.json` — machine-readable design tokens (color ramps, shadows, motion, breakpoints).

## Repository Structure

- `src/` — explicitly allowlisted static assets, `Main.css`, `ResearchGroup.js` and `Language.js`. The latter two contain build-time message placeholders.
- `build/pages/` — shared Nunjucks page templates and document layout. English routes live at `/`; Russian routes use `/ru/`. Only the documented prototype legal and Help link redirects are retained.
- `build/languages.js` owns language IDs, native names, direction and route prefixes; `build/links.json` owns nontranslated links and asset paths.
- `build/locales/{en,ru}.json` — landing translation catalogs, separate from the prototype. Update both locales and preserve interpolation and plural contracts.
- `build/build.js`, `build/localization.js` — Eleventy rendering, strict locale validation, asset allowlist and production/local-test artifact creation.
- `build/site-edition.js` — checked-in production edition and independent legacy/redesign selector. Keep redesign-only templates gated by `siteEdition` and assets in `build/redesign/assets/`, explicitly listed in `build/redesign/assets-manifest.json`.
- Prototype screenshots and brand assets are binary source assets; do not edit them.
- `.github/workflows/validate-landing.yml` — validation, immutable artifact retention and automatic Cloudflare deployment from `default` through `cloudflare-production`, with a manual retry on `default`.
- `.github/workflows/deploy-preview.yml` — independent redesign local-test deployment to `geneograph-preview` through `cloudflare-preview`, from `default` only. Keep simulated forms and noindex headers; use `wrangler.preview.jsonc`. Never deploy the preview artifact to the production Worker.
- `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json` — design and product sources of truth.

## Engineering workflow

- Keep solutions proportionate to the current project and actual users. Do not invent speculative safeguards, extra build modes, feature gates, layers or abstractions for hypothetical risks. The existing legacy/redesign edition boundary and explicitly approved relaunch are sufficient for unfinished redesign work; make implemented redesign pages directly accessible in its navigation. Ask before adding restrictions or infrastructure beyond the agreed scope. Preserve established protections for real data, forms and deployment.

- Review-only and planning tasks do not authorize implementation. Keep authorized assignments focused; verify current source and relevant issues, and finish all in-scope work before handoff. Preserve unrelated edits and report blockers and unverified checks.
- Connected GitHub implementation uses focused `feature/<short-name>` or `fix/<short-name>` branches from `default`, lowercase hyphenated names (maximum 30 characters), one commit per logical change with a capitalized imperative subject (maximum 72 characters, no conventional-commit prefix), and a reviewed PR. Batch related file changes; do not commit directly to `default`, force-push or merge without explicit authorization. Local workspace Git mutations require the founder's authorization.
- Follow [doc/architecture.md](doc/architecture.md) for prototype-aligned build conventions and documentation ownership. Maintain one authoritative home per topic; update affected docs with the change and distinguish current implementation from planned requirements. Do not mark checks complete without evidence.
- After build tooling is introduced, validate the generated `bin/` artifact and use pipeline checks in `scripts/`, reusable regression tests in `tests/`, and ignored disposable investigations in `tests/temp/`. Use proportionate checks and Node built-ins; do not add frameworks without a demonstrated need. Retain existing formatting conventions.

## File Format Rules (from `.gitattributes` / `.editorconfig`)

- Encoding is UTF-8 for all text files.
- Line endings and indentation by file type:
  - CRLF: `.txt`, `.md` (2-space indent), `.editorconfig` (4-space indent).
  - LF: `.htm`, `.html`, `.css`, `.json`, `.js` (4-space indent), `.gitattributes`, `.gitignore` (tab indent).
- Always end files with a final newline.
- `.svg`, `.png`, `.webp`, `.ico` are binary — never normalize them as text.

## Coding Conventions

- Keep runtime plain, standards-based HTML/CSS/JS; Wrangler is a pinned build and deployment dependency. Build-time dependencies and source restructuring are allowed only within the approved, separately assigned migration stages documented in `doc/architecture.md`.
- JavaScript: Allman-style braces (opening brace on its own line), single quotes for strings, no semicolons omitted inconsistently (follow existing style in `ResearchGroup.js`).
- CSS: custom properties in `:root` for tokens (`--bg`, `--green`, `--max`, etc.); reuse tokens instead of hard-coded values.
- HTML: semantic elements (`section`, `figure`, `article`, `nav`), explicit `width`/`height` on images, `loading="lazy"`/`decoding="async"` for non-hero images, `fetchpriority="high"` only for the hero image.
- Language switching navigates to equivalent localized pages. Build-time i18next generates text and interactive messages from the EN/RU catalogs. Preserve explicit language preference and never automatically redirect.

## Mandatory Decomposition Rule

The project must stay a decomposed static site at all times — during refactors, rewrites and redesigns alike:

- **No inline CSS or JavaScript in HTML.** All styles live in `.css` files and all behavior lives in `.js` files, linked via `<link rel="stylesheet">` and `<script src="..." defer>`. Do not add `<style>` blocks, inline `style="..."` attributes, or `onclick`/inline event handlers in markup. If styling or behavior is needed, put it in the appropriate external file.
- **Keep markup structural.** HTML carries content and semantics only; presentation belongs in CSS, logic in JS.
- **Keep the project static.** No client-side framework or server runtime. Current deployed output is generated static `bin/` from the scoped Node/npm build. No unnecessary bundler or runtime dependency.
- Maintain shared templates, both locale catalogs and the static asset allowlist. Do not move unrelated assets merely for consistency.

## Content and Design Rules

- Capitalization: the product is **GeneoGraph**; the visual board/workspace is **Geneograph**.
- The interactive application is a prototype. Never present planned capabilities as shipped; distinguish prototype behavior from product direction.
- Public privacy and license notices must use concise, professional, user-facing language. Include applicable rights, legal terms, material data flows, required notices and attribution; keep audit records, issue/PR references, internal deliberations, account/billing details and provenance discussions outside the website. Do not make unsupported claims about permissions or compliance. Preserve legally necessary disclosures, attribution and effective source access. Obtain approval before changing source-distribution or hosting arrangements.
- Use the Whiskerfield sample project (Silver Whiskerfield, Luna Purrington, the Meowbridge marriage record) consistently across module views. This is sample data, not historical records.
- Preserve the existing charcoal/green palette in the public legacy edition. The redesign uses the pinned prototype semantic palette and the separately approved editorial colors documented in DESIGN.md. Keep relationship and status semantics independent.
- Typography: the legacy edition uses Manrope throughout; redesign editorial display uses EB Garamond and interface/body text uses Manrope. Content width is capped at 1320px.
- Preserve the restrained legacy presentation. In the redesign, follow the approved Art of Discovery editorial direction and meaningful relationship visuals; do not introduce fake dashboards, glass/glow effects or generic startup motifs.
- Prototype captures are static images identified as sample-project views; wrap wide ones in keyboard-focusable scroll regions (`.image-scroll` with `tabindex="0"`, `role="group"`, descriptive `aria-label`).

## Accessibility Requirements

Maintain on every change:

- Semantic heading hierarchy and skip link.
- Keyboard focus styles (`:focus-visible` with the green outline) and `tabindex`-focusable scroll regions.
- Native links and controls (`<a>`, `<button>`, `<details>`).
- Legible contrast; secondary text must stay readable, not faint.
- Reduced-motion support and non-color labels for uncertain relationship states.
- Descriptive `alt` text for prototype captures; decorative images use `alt=""`.

## Deployment

- Pushes to `default` trigger Cloudflare build, validation and deployment. Keep `default` release-ready. Cloudflare is the only landing deployment workflow; the prototype's GitHub Pages deployment is independent. Keep `route` and `routes` absent from Wrangler configuration; domain bindings are managed separately, and routine CI must not edit DNS or routes.
- Cloudflare serves the production `bin/` artifact. Run `npm run build:local` and open `bin/index.html` for non-submitting local review; use local HTTP/Wrangler dev for routing checks. The production build contains the live form configuration and requires controlled, authorized submission tests. The approved hosted redesign preview uses the same local-test output at `preview.geneograph.com`; no branch previews or live preview forms. Production deployment, cutover and rollback requirements are in `doc/architecture.md` and #21/#22.
- Local builds and watch default to redesign; append `-- legacy` to review the old edition. CI tests both editions and production deploys only the checked-in edition. Do not change the production edition without explicit #22 relaunch authorization. New redesign-only routes, content and runtime messages must be gated at build time; never expose drafts in legacy output.
- The non-deployed `design-backups/` directory (if present) holds prior illustrative designs; do not link it into the live site.

## License

Repository contents are licensed under GNU GPL 3 (see `LICENSE.txt`). Do not add code with incompatible licenses.
