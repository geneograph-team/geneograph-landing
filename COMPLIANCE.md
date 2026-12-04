# Landing compliance handoff — issue #2

This is a technical implementation record, not legal certification.
The public repository retains GPL-3.0. The landing now uses Cloudflare Workers Static Assets; the separate prototype remains on GitHub Pages. See [deployment and rollback runbook](doc/cloudflare-cutover-draft.md). The hosting-specific transparency review is recorded below. This is not a certification of GDPR compliance; verify account-specific contractual arrangements and retention separately. Historical findings below describe the earlier GitHub Pages deployment.
Ongoing requirements are tracked in [landing issue #4](https://github.com/geneograph-team/geneograph-landing/issues/4).
Keep personal information, account-specific evidence, contracts, internal
decisions and confidential legal assessments in restricted records.

## Verified technical inventory

- Manrope variable TTF and OFL 1.1 are copied byte-identically from
  [Google Fonts pinned revision](https://github.com/google/fonts/tree/b31870aff700ab7a1d74fa0c6887d95beb9e0037/ofl/manrope).
  Font blob: `75274da58537d6123b14f2cd0c355ad4681fc2b3`.
  License blob: `e271172a9ed0cddc895aabb6509f1c7d880b492d`.
  The upstream metadata declares weights 200–800, Latin, Latin Extended,
  Cyrillic and Cyrillic Extended (also Greek and Vietnamese). No font modification.
  No Google Fonts stylesheet or preconnect is needed.
- No bundled JS dependencies. ResearchGroup.js uses native browser form/fetch APIs
  with Web3Forms. Existing form endpoint and access key unchanged.
- The project logo is project-created. Icons are project-created or sourced
  from [SVG Repo](https://www.svgrepo.com/); see its
  [licensing page](https://www.svgrepo.com/page/licensing/).
  Free availability does not establish permission or waive attribution.
  Verify individual terms where applicable. The EN/RU Legal pages include
  an attribution and rights reporting route; review reports and correct
  credits, replace or remove affected material as appropriate.
- PRODUCT.md identifies the Whiskerfield sample project as the screenshot
  source. Captures and sample content are project-created; third-party
  materials remain subject to applicable terms. Coordinate provenance and
  permissions with [prototype #429](https://github.com/geneograph-team/geneograph-prototype/issues/429).
  Files remain unchanged; unreferenced files are included by the current
  copy-all deployment.

- `src/prototype-albums-expanded.png` — referenced in HTML; project-created capture/content; verify applicable third-party rights.
- `src/prototype-albums.webp` — not found in HTML src/srcset references; project-created capture/content; verify applicable third-party rights.
- `src/prototype-archive-expanded.png` — referenced in HTML; project-created capture/content; verify applicable third-party rights.
- `src/prototype-archive.webp` — not found in HTML src/srcset references; project-created capture/content; verify applicable third-party rights.
- `src/prototype-family-tree-hero.png` — referenced in HTML; project-created capture/content; verify applicable third-party rights.
- `src/prototype-family-tree.webp` — referenced in HTML; project-created capture/content; verify applicable third-party rights.
- `src/prototype-geneograph-household.png` — referenced in HTML; project-created capture/content; verify applicable third-party rights.
- `src/prototype-geneograph.webp` — not found in HTML src/srcset references; project-created capture/content; verify applicable third-party rights.
- `src/prototype-notes-daisy.png` — referenced in HTML; project-created capture/content; verify applicable third-party rights.
- `src/prototype-notes.webp` — not found in HTML src/srcset references; project-created capture/content; verify applicable third-party rights.
- `src/prototype-people-profile-updated.png` — referenced in HTML; project-created capture/content; verify applicable third-party rights.
- `src/prototype-people-profile.webp` — not found in HTML src/srcset references; project-created capture/content; verify applicable third-party rights.

## Shared website and demo notices

Founder decision, 4 December 2026 (#35): the prototype owns its runtime
library license and copyright notices. Its Rollup build generates
`bin/THIRD-PARTY-NOTICES.txt` from bundled dependencies and supplemental
notices, and distributes required license files with the copied runtime
assets. Source review at prototype
[91da636](https://github.com/geneograph-team/geneograph-prototype/commit/91da636f60bfb9f15b8de8289b6aee166d442377)
confirms the generation and dependency-presence checks. The website links
to that artifact rather than keeping a manually maintained package index
and duplicate library license texts. Preserve the landing's own GPL text,
Manrope and EB Garamond licenses, and map-style notice/attribution used by
the landing. The prototype's existing source-distribution arrangements are
unchanged; no new source-code announcement on Legal.

The public link to the generated notices and completeness of the exact
deployed notices still require verification. A build check for dependency
names is not a legal review of all applicable notice obligations.

The public privacy notice is edited for clarity in both languages and both
editions. Remove internal form-integration status, hosting product names,
library-hosting mechanics and administrative wording; retain recipient,
retention, storage, external request, international transfer, legal-basis
and rights disclosures. No actual processing or service configuration is
changed. The existing controller description still requires confirmation
of the legally required identity and contact information before relaunch;
do not infer personal identifying details. This is not a legal clearance.

## Privacy and service evidence (reviewed 26 Nov 2026)

- [GDPR Articles 6, 13 and 15–22](https://eur-lex.europa.eu/eli/reg/2016/679/oj):
  controller identity, legal basis, retention, recipients/transfers, rights and
  complaint route must be established for actual processing.
- [Web3Forms terms](https://web3forms.com/terms), [privacy](https://web3forms.com/privacy)
  and [DPA](https://web3forms.com/dpa) describe service processing, retention,
  subprocessors and applicable international transfer terms. Verify the actual
  processing arrangements and retain supporting account evidence privately.
  Public privacy notices describe the service's role and current data flows.
- [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
  explains IP logging. [Hosting limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
  restrict online-business/e-commerce/SaaS use. Review suitability before
  commercial launch; no hosting migration in this issue.
- Prototype data flows reviewed from pushed default
  `db987a97e323a69043d2314a7314fe9272e4d998`: local in-memory research,
  persisted preferences, Quill/jsDelivr, MapLibre/unpkg, OpenFreeMap map tiles,
  Geoapify → LocationIQ place queries and user-triggered MyHeritage photo fetches
  from supported GEDCOM links. See prototype #430 and PR #433.
- [Geoapify privacy](https://www.geoapify.com/privacy-policy/),
  [LocationIQ privacy](https://locationiq.com/privacy),
  [OpenFreeMap privacy](https://openfreemap.org/privacy/) reviewed as public
  provider references, not account-specific agreements.
- Landing source contains no analytics or tracking cookie/storage code. Actual
  browser and hosting behavior still needs verification. No cookie banner added
  absent a demonstrated requirement.

## Hosting transparency review (2 Dec 2026)

- GDPR [Articles 6, 12, 13, 28 and 44–49](https://eur-lex.europa.eu/eli/reg/2016/679/oj) require a lawful basis, intelligible disclosure of recipients or sufficiently specific categories, retention criteria and applicable third-country transfer safeguards, and appropriate processor arrangements. Article 13 does not categorically require naming every recipient. Naming the two known hosting providers is a proportionate way to improve transparency following the migration.
- Reviewed Cloudflare's [Privacy Policy](https://www.cloudflare.com/privacypolicy/), [customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/), [GDPR information](https://www.cloudflare.com/trust-hub/gdpr/) and [security cookie documentation](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/). These describe end-user request metadata, service/security purposes, retention criteria and international transfer mechanisms. The published DPA references the EU–U.S. Data Privacy Framework and standard contractual clauses. Do not promise EU-only processing or a fixed hosting-log retention period without verified evidence.
- Account configuration checked via Cloudflare: no Web Analytics sites configured; Bot Fight Mode and JavaScript bot detection disabled; Worker Logpush disabled, no tail consumers, no runtime bindings. Managed firewall/DDoS rulesets are present. These settings do not exclude every possible security challenge or security cookie, nor establish the absence of all provider logs. No new analytics, cookies or security settings enabled by this change.
- EN/RU notices identify Cloudflare Workers Static Assets for the website and GitHub Pages for the demo, state the website operator's legitimate interest in service delivery/security, explain technical metadata and retention criteria, distinguish optional tracking from potential security cookies, and describe published transfer safeguards. Form handling and all existing rights/consent notices are unchanged.
- Verify the actual applicable Cloudflare contract/DPA and transfer arrangements in restricted account records, confirm controller identity disclosures, and confirm observed live cookie/header/network behavior before asserting full legal compliance. No account-specific agreements, personal information or private legal assessment are published. Existing nonessential tracking remains prohibited; if new features use nonessential terminal storage, assess consent requirements before enabling them.

## Language choice storage assessment

The language selector and dismissal suppress the language suggestion for the
current browser-tab session using sessionStorage. They do not direct users to
a different language automatically or transmit this setting for analytics.
The EN/RU privacy notices disclose this purpose, session duration and lack of
tracking. Earlier persistent values are not read by the new code.

The [EDPB guidance on the technical scope of ePrivacy Article 5(3)](https://www.edpb.europa.eu/documents/guideline/guidelines-22023-on-technical-scope-of-art-53-of-eprivacy-directive_en)
covers storage and access technologies beyond cookies. The UK ICO describes
a session-limited appearance exception for preferences in its
[storage/access guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/).
This implementation limits storage to the immediate interface preference;
session duration alone does not establish an EU exemption. Confirm the
applicable jurisdiction and exception with qualified counsel before treating
the assessment as legal clearance. No analytics or tracking banner was added.

## Redesign appearance and typography

The redesign loads EB Garamond locally from the pinned Google Fonts source and
distributes its SIL OFL 1.1 notice alongside the existing Manrope notice.
The redesign Legal pages provide the font credit and license link. Build-only
tools are not distributed as browser libraries.

Only an explicit appearance selection writes persistent browser
localStorage; the redesign privacy notices disclose this and the absence of
tracking. The earlier language-suggestion setting remains session-only.
Determine applicable consent requirements with qualified counsel for the
intended jurisdictions before public relaunch; do not treat this technical
record as legal certification.

## Ongoing requirements

Track the following in landing issue #4 and applicable prototype issues.

- Verify legally required controller identity and contact disclosures, lawful
  bases, rights and complaint mechanisms, recipients, retention and transfer
  safeguards in both Legal page privacy sections.
- Verify processor/service terms, security, retention/deletion and consent
  and withdrawal processes for hosting, forms, email and optional demo
  services. Retain private agreements and verification evidence separately.
- Maintain asset provenance, required credits and rights-report handling.
  Resolve applicable licensing questions without publishing private evidence.
- Keep the distributed GPL text byte-identical to the root license and verify
  corresponding source access for each deployed revision. Obtain specific
  approval for any required deployment-workflow change.
- Reassess applicable privacy, distribution and hosting requirements when
  services, product features or release scope change. Obtain appropriate legal
  review where necessary.

## QA pending

Test all six primary pages in both languages and their current legal anchors
in a real browser at mobile/desktop widths; check keyboard, font loading, network/storage,
local license/source paths and form validation/success/error using controlled
test data. Do not send unsolicited submissions. Verify exact deployed artifact
and links after publication. Record results in the technical tracker.
