# AGENTS.md

Guidelines for AI agents working on the GeneoGraph landing repository. These rules match the [prototype's agent rules](https://github.com/geneograph-team/geneograph-prototype/blob/default/AGENTS.md); landing-specific differences are stated explicitly. Apply the common rules and permissions for your assigned environment.

## 1. Project and authoritative references

GeneoGraph landing is a static multi-page site (English, Russian and Ukrainian) for the GeneoGraph genealogy research workspace, built with Node/npm tooling into plain HTML, CSS and vanilla JavaScript. Eleventy, Nunjucks and build-time i18next generate the localized pages into `bin/`, which Cloudflare Workers Static Assets serves. The primary conversion is the "Try Demo" CTA pointing to `https://geneograph-team.github.io/geneograph-prototype/`. Run `npm ci`, `npm run build:local`, then `npm run serve:bin` and open `http://127.0.0.1:8787/`. See [development](doc/development.md).

Read this file first, then the related issue, PR and relevant sections below. Current source and approved product decisions take precedence over stale descriptions; report discrepancies rather than choosing silently.

| Task | Additional reading |
| --- | --- |
| Product content and positioning | [product.md](doc/product.md) |
| Design, styling and accessibility | [design.md](doc/design.md); `.impeccable/design.json` (machine-readable tokens) |
| Build, localization, hosting and deployment | [Architecture](doc/architecture.md); [deployment runbook](doc/deployment-runbook.md) |
| Prototype captures | [design.md](doc/design.md#homepage-implementation) |
| Licensing, privacy and notices | `doc/compliance.md` (private, kept outside Git; if it is missing, ask the founder and never commit it) |
| Documentation | [Documentation ownership](doc/architecture.md#documentation-ownership-and-verification) |
| Connected GitHub PR | [Branching](doc/git-branching-model.md); [commit style](doc/git-commit-style.md) |

Retrieve targeted sections, not every document; expand as correctness requires. Follow documentation ownership rather than duplicating requirements.

### Repository structure

- `src/` — site source, grouped like the prototype: `core/` (palette, base styles, appearance and language scripts), `shared/` (header, footer and forms used on several pages), `pages/<page>/` (each page's template with its own styles and scripts), `templates/` (the shared layout and components) and `images/<group>/`. Every published file is listed in `build/assets-manifest.json`; `build/assets.js` maps it to its public path under `/assets/` (the logo and third-party notices keep root paths). `core/language.js` and `shared/forms.js` contain build-time message placeholders.
- Page templates in `src/pages/` render English routes at `/` and Russian and Ukrainian routes under `/ru/` and `/uk/`. Former `.html` URLs are not redirected.
- `build/languages.js` owns language IDs, native names, menu codes, direction and route prefixes; `build/links.json` owns external links (the demo, Ko-fi donation page and prototype licence pages); `build/navigation.js` owns header/footer destinations and their availability.
- `locales/<language>.json` — landing translation catalogs (one per language, used through the `tr` filter), separate from the prototype and edited by translators in Fink through `project.inlang/settings.json`. Update every locale and preserve interpolation and plural contracts.
- `build/build.js`, `build/assets.js`, `build/localization.js` — Eleventy rendering, asset publishing paths, strict locale validation, asset allowlist and production/local-test artifact creation.
- `build/palette-source/` — pinned prototype palette snapshots; `src/pages/showcase/showcase.css` styles the local-only design-system showcase.
- `worker/index.js` — the production form Worker, which emails form submissions; see [architecture](doc/architecture.md). This repository is public: its receiving addresses are Worker secrets and must never be committed.
- `scripts/` — pipeline-critical tools (build identity, palette sync).
- `tests/landing/` — maintained regression checks run by `npm test`; `tests/temp/` is ignored and disposable.
- `.github/workflows/validate-landing.yml` — validation, immutable artifact retention, automatic Cloudflare deployment from `default` through `cloudflare-production` with a manual retry on `default`, and a permanent GitHub Release of each deployed archive.
- `.github/workflows/deploy-stage.yml` — stage preview: a push to the `stage` branch deploys local-test output to `geneograph-preview` through `cloudflare-preview`. Keep simulated forms and noindex headers; use `wrangler.preview.jsonc`. Never deploy the stage artifact to the production Worker.
- Prototype screenshots and brand assets are binary source assets; do not edit them.

## 2. Agent workflows and permissions

### Execution continuity

**Complete the entire authorized assignment in the current session.** A plan, subtask, checklist item, passing check or progress report is not an approval gate. Do not expand into unassigned stages or unrelated fixes; discovery and review do not authorize implementation.

Batch changes and verification (section 6). Continue independent authorized work even when a dependent step or founder QA is pending. Pause only the affected work for a concrete blocker, explicit approval gate or material undecided choice (approved content, design, legal notices, deployment or ownership). Routine decisions within approved constraints need no confirmation.

Finish when authorized work is complete or no further safe progress is possible. If blocked or limited, preserve a coherent increment and report completed work, exact blocker, remaining work and verification. Pending founder acceptance can prevent closeout, not independent implementation.

### Local workspace agents

- Work only in `E:\Geneograph\Concept\geneograph-landing`; confirm the directory first. The prototype at `E:\Geneograph\Concept\geneograph-prototype` is a separate workspace and is read-only from landing work. Preserve all pre-existing files, staged and unstaged edits.
- **Local commits only, on `default`.** Commit authorized work on `default` unless the founder explicitly names another branch; if the checkout is on a different branch, report it instead of switching. Make **one commit per logical change** (code, tests, localization and docs together), following [commit style](doc/git-commit-style.md). Stage only that change's files; never include unrelated or pre-existing edits. Keep all work on that one branch. Read-only Git inspection is allowed: `git --no-optional-locks status`, `git diff` (including staged), `git log`, `git show`, `git branch --list`, `git rev-parse`. Avoid optional index writes/external diff helpers. Inspect before editing.
- Fetch from an existing configured remote only when its fetch refspec is limited to remote-tracking refs: `git fetch --no-prune --no-tags --no-recurse-submodules --no-auto-maintenance <remote>`. Fetch may update remote-tracking refs and FETCH_HEAD, not local branches, tags, index or working tree. Never add/reconfigure remotes, prune or fetch into local branches. If unsafe/unavailable, inspect existing history and report the limit.
- **No other Git mutations:** amends, branch/tag creation/deletion, checkout/switch, reset/restore, stash, clean, cherry-pick, merge, rebase, pull, push, worktree/configuration changes or PRs. Never push: a push to `default` deploys the production landing, and a push to `stage` deploys the stage preview. Do not bypass via APIs, scripts or connected tools. Staging for the logical commit and fetch are the only exceptions; obey narrower assignment restrictions.
- For explicitly assigned issues, connected Issues tools may update the issue description, checklist or progress only. Read it first, preserve scope/decisions, mark only checked or explicitly accepted tasks complete; pending checks stay pending. Update at meaningful status change or handoff. No closing/reopening, label/assignee/milestone changes, new issues or unrelated edits without specific authorization. If access fails, provide an issue-ready summary.

### Connected GitHub PR agents

- These are cloud agents, such as ChatGPT, working through the connected repository. Only explicit connected-repository implementation assignments authorize this workflow. A local agent must not switch to bypass permissions. Review/report requests authorize no edits. Inspect pushed `default`, affected source, related issues/PRs; unpushed local work is invisible.
- Create a focused `feature/<short-name>` or `fix/<short-name>` branch from `default` (lowercase, hyphenated, maximum 30 characters). Never commit directly to `default`, force-push, overwrite unrelated work or merge without explicit authorization.
- **One commit per logical change, never per file.** Include code, tests, localization and docs together using a batched Git tree, one commit and one branch-ref update; never a per-file Contents API commit loop. Split only genuinely independent changes or review follow-ups. Capitalized imperative header, maximum 72 characters, no conventional-commit prefix.
- Review final diff/files, run available relevant checks and open a PR against `default`. The landing has no pull-request CI; record that checks were not run by CI. Link the issue as applicable; state root cause, scope, tests, limitations and manual QA. Leave unmerged; revise the existing PR branch when feasible.

### Issue scoping and token efficiency

Keep issues compact current implementation briefs, not transcripts. Prefer a few thousand characters when sufficient. Include goal/owner, approved requirements and unresolved decisions, scope/dependencies/non-goals, testable acceptance, source entry points and authoritative references. Use one owner per shared mechanism; avoid unnecessary serial dependencies, reopening accepted work or repeating generic rules.

Assign permissions by workflow, not model name: planning/review agents for discovery and coordination, connected PR agents for small isolated changes, local agents for broad investigation, cross-page implementation, debugging and technical verification. Discovery is not implementation permission.

Keep umbrellas shorter than child tasks. Preserve approved requirements regardless of size; before compressing an issue, preserve prior scope/evidence in a linked comment or authoritative document. Separate historical proposals from applicable requirements. Link detailed measurements/rationale rather than repeating them. Keep progress current in the issue or one concise handoff at meaningful status change, completion or a genuine blocker, not every subtask. Scope economy never waives investigation or verification.

## 3. Investigate before implementing

**Investigate comprehensively; implement proportionately.** Assess risk by affected behavior and published content, not patch size.

1. Establish intended end-to-end outcome, actual behavior and root cause. Screenshots/reports are evidence, not exhaustive acceptance criteria.
2. Trace templates, includes, catalogs, navigation registry, CSS, scripts, asset allowlists and build checks that produce or consume the affected output.
3. Check adjacent paths and both locales, both build modes (production/local-test), Light/Dark/System appearance, desktop/mobile layouts, no-JS and reduced-motion states as applicable.
4. Identify approved acceptance criteria, dependent pages and proportionate checks before editing. Explain significant trade-offs; seek direction only for material undecided choices or explicit gates.
5. Fix the owner, not symptoms. Reuse shared components, templates and tokens; reconcile superseded logic and selectors; avoid duplicate rules, unnecessary guards, `!important` and override layers. Explain compatibility exceptions.

Search targeted symbols and bounded ranges first, expanding for dependencies and uncertainty. Do not infer full behavior from one snippet or read unrelated histories, raw logs and large files indiscriminately. Report unrelated cleanup separately.

## 4. Architecture and coding constraints

- **Simplicity first (KISS, YAGNI, pragmatic reuse).** Keep solutions proportionate to the current project and actual users. Do not invent speculative safeguards, extra build modes, feature gates, layers or abstractions for hypothetical risks. Use the `stage` branch preview to review unfinished work before it reaches `default`; make implemented pages directly accessible in the site navigation. Ask before adding restrictions or infrastructure beyond the agreed scope. Preserve established protections for real data, forms and deployment.
- Follow [doc/architecture.md](doc/architecture.md) for prototype-aligned build conventions and documentation ownership. Build-time dependencies and source restructuring are allowed only within approved, separately assigned stages documented there. Wrangler is a pinned build and deployment dependency.
- Use pinned npm dependencies. Avoid new dependencies, permanent tooling, test frameworks or fixtures without demonstrated need and founder authorization; use Node built-ins. Keep disposable work in ignored `tests/temp/`. Never commit credentials or private genealogy material.
- Language switching navigates to equivalent localized pages. Build-time i18next generates text and interactive messages from the language catalogs (currently EN/RU/UK). Preserve explicit language preference and never automatically redirect.
- Production and local-test builds render the same pages; they differ only in live form configuration, `noindex` headers and local-only design-system showcases. Never publish drafts, placeholders or local-only pages in production output.

### Mandatory decomposition rule

The project must stay a decomposed static site at all times — during refactors, rewrites and redesigns alike:

- **No inline CSS or JavaScript in HTML.** All styles live in `.css` files and all behavior lives in `.js` files, linked via `<link rel="stylesheet">` and `<script src="..." defer>`. Do not add `<style>` blocks, inline `style="..."` attributes, or `onclick`/inline event handlers in markup.
- **Keep markup structural.** HTML carries content and semantics only; presentation belongs in CSS, logic in JS.
- **Keep the project static.** No client-side framework. The only server code is the form Worker in `worker/`; do not extend it without founder approval. Deployed pages are generated static `bin/`. No unnecessary bundler or runtime dependency.
- Maintain shared templates, both locale catalogs and the static asset allowlists. Do not move unrelated assets merely for consistency.

### Coding conventions and file formats

- JavaScript: Allman-style braces (opening brace on its own line), single quotes for strings, consistent semicolons (follow existing style in `src/shared/forms.js`).
- CSS: custom properties in `:root` for tokens (`--bg`, `--green`, `--max`, etc.); reuse tokens instead of hard-coded values.
- HTML: semantic elements (`section`, `figure`, `article`, `nav`), explicit `width`/`height` on images, `loading="lazy"`/`decoding="async"` for non-hero images, `fetchpriority="high"` only for the hero image.
- Encoding is UTF-8 for all text files; always end files with a final newline. Retain existing formatting conventions.
- CRLF: `.txt`, `.md` (2-space indent), `.editorconfig` (4-space indent). LF: `.htm`, `.html`, `.css`, `.json`, `.js` (4-space indent), `.gitattributes`, `.gitignore` (tab indent).
- `.svg`, `.png`, `.webp`, `.ico` are binary — never normalize them as text.

## 5. Product, design and accessibility

- **GeneoGraph** is the product; **Geneograph** the visual canvas. GeneoGraph is a working app and the online version is its demo; do not call either a prototype in public text. Never present planned or simulated capabilities as shipped.
- Use the fictional Whiskerfield sample project (Silver Whiskerfield as the narrator, his family and the Hartleys) consistently. This is sample data, not historical records. Do not present illustrative artwork as real product UI.
- Public privacy and license notices use concise, professional, user-facing language. Include applicable rights, legal terms, material data flows, required notices and attribution; keep audit records, issue/PR references, internal deliberations, account/billing details and provenance discussions outside the website. Do not make unsupported claims about permissions or compliance. Obtain approval before changing source-distribution or hosting arrangements.
- The site uses the pinned prototype semantic palette, the approved editorial colors and the single Georgia/system-ui type pairing documented in [design.md](doc/design.md) (no web fonts), following the Art of Discovery direction. Content width is capped at 1320px. No fake dashboards, glass/glow effects or generic startup motifs. Keep relationship and status semantics independent.
- Prototype captures are static images identified as sample-project views; wrap wide ones in keyboard-focusable scroll regions (`.image-scroll` with `tabindex="0"`, `role="group"`, descriptive `aria-label`).
- Maintain semantic heading hierarchy and skip link, native links and controls (`<a>`, `<button>`, `<details>`), `:focus-visible` outlines, focusable scroll regions, legible contrast (secondary text stays readable), reduced-motion support, non-color labels for uncertain relationship states and descriptive `alt` text (decorative images use `alt=""`).

## 6. Verification and completion

Verification follows regression impact, **not lines changed**.

- **Low:** isolated docs/copy/noninteractive style: exact edits, formatting and applicable static checks.
- **Medium:** interactions, navigation, shared components/styles, localization structure: `npm test`, affected locales and states; founder-led visual/interactive QA.
- **High:** forms and submission, legal/privacy notices, build/allowlist, routing/redirects or deployment output: verify invariants in both build modes, inspect the generated `bin/` artifact and require browser evidence even for a small patch.

Investigate, implement the authorized scope, then batch relevant checks; run intermediate checks when necessary for baseline, reproduction, prerequisites, safety or explicit requirements. Validate the generated `bin/` artifact; use `npm test` for broad changes and integrated closeout and targeted `tests/landing/` checks for narrow ones. Fix relevant failures and rerun affected checks. Tests protect stable behavior, not incidental implementation; no permanent test per issue, coverage quota or new framework. Founder approval is required to remove unique material coverage.

Founder-led browser QA is the default. Provide a compact checklist with exact build/environment, setup, steps and expected outcomes. Agents may run minimal targeted browser tests when necessary evidence cannot reasonably come from deterministic tests or founder QA; explain why, limit scope, and seek approval for broad campaigns. Explicit founder QA assignments take precedence. No browser for docs-only changes. Use `npm run build:local` output for review; never submit the production form except in controlled, authorized tests.

Never skip material correctness, security, accessibility, licensing or deployment evidence to save tokens. Distinguish implementation, agent checks, founder results and unperformed checks; do not claim unrun QA passed or mark checks complete without evidence. Update affected docs with the change, maintaining one authoritative home per topic and distinguishing current implementation from planned requirements. Review final diff/edited files, temporary artifacts and whitespace. Report commands/results, untested behavior and risks; give manual steps if automation is unavailable.

## 7. Protected operations

- **Every CI or deployment change requires separate, specific founder approval**, even with implementation authorization. This includes GitHub Actions workflows, Wrangler configuration, build/publish scripts, triggers, test jobs, environments, secrets and CI settings. Ask before modifying them; never alter CI just to run tests.
- Pushes to `default` trigger validation and deployment of the production landing (live forms). Pushes to `stage` deploy the stage preview (local-test output, simulated forms, noindex). Keep `default` release-ready. Cloudflare is the only landing deployment provider; the prototype's GitHub Pages deployment is independent. Keep `route` and `routes` absent from Wrangler configuration; routine CI must not edit DNS or routes. Never deploy local-test output to the production Worker or production output to the preview Worker. Deployment and rollback requirements are in [doc/architecture.md](doc/architecture.md) and the [deployment runbook](doc/deployment-runbook.md).
- The production build contains the live form configuration; never publish it manually. Local-test output must not submit forms or contain live endpoints or keys.
- The non-deployed `design-backups/` directory (if present) holds prior illustrative designs; do not link it into the live site.
- Protect all user work and unrelated repository files. Never change agreed product scope or merge without authorization.
- The landing is proprietary, all rights reserved (`LICENSE.txt`); it is not open source. Do not add code or assets whose license would require releasing the landing's source (for example GPL or AGPL code), and keep third-party notices required by included material.
