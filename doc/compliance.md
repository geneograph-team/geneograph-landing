# Compliance

This file records the landing website's licensing and privacy position and
the rules that keep it accurate. Agreements, account records and legal
assessments are kept outside this repository.

The public statements live on the generated Legal page (`/legal/` and its
localized routes, `#privacy` and `#licenses`). When the site's behavior
changes, update the Legal page first, then this file.

## Licensing

| Item | Position |
| --- | --- |
| Landing source, content and design | Proprietary, all rights reserved ([LICENSE.txt](../LICENSE.txt)). The site publishes no license text of its own. |
| Interactive demo | A separate project, proprietary and all rights reserved; its source is public so it can be read. The Legal page links to the demo's own license text and to its build-generated third-party notices, which the prototype maintains. |
| Screenshots, illustrations and artwork | Created by the founder. Screenshots show the fictional Whiskerfield sample project ([product.md](product.md)); some of the sample photographs visible in them are CC0 or public domain and need no credit. |
| Logo and icons | Project-created, or from [SVG Repo](https://www.svgrepo.com/) under its [licensing terms](https://www.svgrepo.com/page/licensing/); credited on the Legal page. |
| Map style | The site publishes `third-party-licenses/map-styles-LICENSE.md` for the demo's map style and credits OpenMapTiles and OpenStreetMap contributors on the Legal page. |
| Fonts | None distributed; pages use the visitor's Georgia and system-ui. |
| JavaScript | No bundled browser libraries. Build tools are not distributed. |

## Data processing

What the website and demo do, as disclosed on the Legal page:

| Activity | Data | Recipients | Legal basis | Retention |
| --- | --- | --- | --- | --- |
| Website hosting | IP address, request metadata | Cloudflare (Workers Static Assets) | Legitimate interest: availability and security | Provider policies and legal obligations |
| Demo hosting | IP address, request metadata | GitHub Pages | Legitimate interest | Provider policies and legal obligations |
| Contact form | Email, subject, message | Web3Forms, then the project's Gmail inbox | Legitimate interest: answering inquiries | As needed to respond; Web3Forms keeps submissions 30 days |
| Early access signup | Email, notice version, interface language | Web3Forms, then the project's Gmail inbox | Consent | Until consent is withdrawn or the early access list is closed |
| Demo maps and place search | Viewed map area, typed place names, IP address | OpenFreeMap; Geoapify, then LocationIQ if needed | — | Provider policies |
| Demo photo import | Supported photo links from an imported GEDCOM file, at the user's request | The linked photo service | — | Provider policies |
| Web Analytics (website and demo visits) | Page address, referring site, browser and device information, loading times; request IP address, which Cloudflare says it discards at the nearest data center | Cloudflare | Legitimate interest: understanding use and keeping the website fast | Aggregated statistics under Cloudflare's policies |
| Demo usage events and heatmaps (PostHog) | A fixed list of named events (for example sample project opened, view switched, file imported, error shown) and heatmap data (click and pointer positions only, element text masked), with page address, browser and device; no names, notes, places, file contents or typed text; IP not stored | PostHog (EU Cloud, Frankfurt) | Legitimate interest: understanding and improving the demo | Up to one year (PostHog free plan) |
| Appearance choice | Light, Dark or System | Browser `localStorage` only | Interface preference, not tracking | Until the visitor changes it or clears site data |
| Language choice or suggestion dismissal | Selected language | Browser `sessionStorage` only | Interface preference, not tracking | Current browser tab session |

- No advertising or tracking cookies. Cloudflare may set security cookies.
- Web Analytics is cookieless and stores nothing in the browser, so it runs
  without a consent step. On the website it measures production pages
  without a query string; plain section links (`#build`) count, other
  fragments and referrers with a query string or fragment do not. The demo
  (`demo.geneograph.com`, its own Web Analytics site) counts page visits only,
  never workspace actions or entered data. Stage and local origins are
  excluded.
- PostHog (project in EU Cloud) runs only in the demo, in cookieless mode
  with in-memory persistence. Autocapture, session replay, surveys and
  exception autocapture are off in the project; heatmaps are on, with element
  text masked; client IP data
  is discarded. Only events on the documented list are sent, and their
  properties never carry user-entered content. Extending the list requires
  updating the Legal page first.
- Demo projects stay in the browser for the session; nothing is stored on a
  server.
- Transfers outside the EEA: Cloudflare's DPA relies on the EU–U.S. Data
  Privacy Framework where applicable and standard contractual clauses;
  Web3Forms operates from India under standard contractual clauses.
- The Legal page also covers data subject rights, consent withdrawal and the
  complaint route to a data protection authority.

## Rules

- **Notice follows behavior.** Before releasing a new data flow, provider,
  form field, cookie or browser storage, update the Legal page in every
  published language and its "Updated" date, then this file.
- **No tracking without assessment.** Do not add advertising, cookies,
  cross-site tracking, session recording or other nonessential storage without
  first assessing consent requirements. Cloudflare Web Analytics is the
  approved cookieless measurement; keep it in manual snippet mode and do not
  extend what it collects without updating the Legal page. Assess bot
  detection challenges and log export separately.
- **No unsupported promises.** Do not claim EU-only processing, fixed provider
  log retention or compliance that has not been verified.
- **Forms.** Only production output contains the live Web3Forms
  configuration; local-test and stage output never submit. When the early
  access signup notice changes, update `research_notice_version` in the signup
  form so each signup records the notice it was given.
- **Credits.** Keep the icon, map and demo notices current. Answer attribution
  or rights reports by correcting the credit, or replacing or removing the
  material.
- **Licenses.** Do not add code or assets whose license would require
  releasing the landing's source. The prototype owns the demo's license and
  third-party notices; the landing links to them.
- **Public wording.** Legal page text is concise and user-facing. Internal
  decisions, audit notes, issue references and account details stay out of it.
- **Private tracking.** Open or pending compliance work is tracked privately,
  never in this repository's files or public issues.

## References

- [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj): Articles 6, 12–13,
  15–22, 28 and 44–49.
- [EDPB Guidelines 2/2023 on the technical scope of ePrivacy Article 5(3)](https://www.edpb.europa.eu/documents/guideline/guidelines-22023-on-technical-scope-of-art-53-of-eprivacy-directive_en).
- Cloudflare: [privacy policy](https://www.cloudflare.com/privacypolicy/),
  [customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/),
  [GDPR](https://www.cloudflare.com/trust-hub/gdpr/) and
  [cookies](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/).
- Web3Forms: [terms](https://web3forms.com/terms),
  [privacy](https://web3forms.com/privacy) and [DPA](https://web3forms.com/dpa).
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
- Demo services: [OpenFreeMap](https://openfreemap.org/privacy/),
  [Geoapify](https://www.geoapify.com/privacy-policy/) and
  [LocationIQ](https://locationiq.com/privacy).
