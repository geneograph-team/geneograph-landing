# Cloudflare cutover and rollback draft

Status: preparation only. GitHub Pages remains the active deployment. The production workflow has not been activated, no production Worker version has been deployed, and no DNS or routing change has been approved. The [production workflow proposal](production-workflow.proposed.yml) is inactive and its deployment job is explicitly disabled. Hosted previews were retired; [historical investigation](historical-preview-investigation.md) records the evidence.

## Inventory as of 2 December 2026

- Public registry RDAP reported registrar Hosting Ukraine LLC, nameservers `ns14.inhostedns.com`, `ns24.inhostedns.net`, `ns34.inhostedns.org`, and `delegationSigned: false`. A resolver returned no DS answer. Confirm the registrar account and parent DS directly before any DNSSEC or nameserver change.
- Public DNS returned apex A records `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; AAAA records `2606:50c0:8000::153` through `2606:50c0:8003::153`; MX preference 0 to `mx.ukraine.com.ua`; two TXT records including SPF `v=spf1 include:_spf.ukraine.com.ua ~all`; no CAA answer; and NXDOMAIN for `www` A. These are resolver observations, not a zone export or proof of ownership. Record TTLs, all records including mail and verification records, and exact authoritative zone data before any change.
- HTTPS requests to the apex and the GitHub Pages URL returned 200; the latter redirected to the apex. Verify the actual GitHub Pages domain binding and TLS settings through the repository settings before cutover.
- The Cloudflare `geneograph-landing` Worker remains present with no production deployment or custom-domain routes. Its workers.dev production endpoint and preview URLs are disabled. The two test preview instances and the Worker-specific preview Access application were removed after anonymous 404 checks and founder-confirmed loss of access. Shared Zero Trust and identity providers were preserved.

## DNS onboarding status — 2 December 2026

Founder-led local testing passed. The Hosting Ukraine export `1700892.txt` contains 12 records: four apex A, four apex AAAA, one `demo.geneograph.com` CNAME to `geneograph-team.github.io`, one apex MX with priority 0, and two apex TXT records. All values matched responses from each of the three authoritative Hosting Ukraine nameservers. The export does not contain SOA or NS records; those are managed separately, and queries for unknown names cannot prove the absence of other unlisted records. Preserve the original export privately and verify the Hosting Ukraine dashboard and registrar again before cutover.

The founder created a Free Cloudflare zone for `geneograph.com`, currently pending nameserver activation. All 12 imported name, type, content and priority values matched the export. Initially the eight apex address records and demo CNAME were proxied and all TTLs were Auto. After DNS Write was granted, the pending zone was updated: all 12 names, types, values and MX priority were rechecked against the export; all proxy-eligible records are DNS-only and every TTL is 900 seconds. This zone is not authoritative. Recheck parity immediately before any separately approved nameserver change.

The parent registry reported `delegationSigned: false` with no DS records; a public resolver also returned no DS answer. Cloudflare reports DNSSEC disabled on the pending zone. Verify registrar and parent state again immediately before any delegation, and never enable or change DS records without a separately approved DNSSEC plan. Current authoritative nameservers remain Hosting Ukraine. HTTPS checks returned 200 for both `https://geneograph.com/` and `https://demo.geneograph.com/`. Preserve the demo CNAME and apex MX/TXT records throughout any migration; do not proxy demo when copying the current DNS behavior.

A normalized DNS-only import file was prepared locally at `tests/temp/geneograph-dns-import.txt`; TXT values were quoted for BIND syntax without changing their content. Its SHA-256 is `e6b2cbd0fa18f8f20a8cdcaf265825deb8b2bad4258da91538ceb543d0599e4d`. It is an ignored working file, not an authoritative backup or an instruction to reimport duplicate records. Keep the original export private.

## Build-only CI preparation

The founder approved adding the [build-only workflow](../.github/workflows/validate-landing.yml) locally. It contains no deployment job or Cloudflare secrets; it checks out full history, runs `npm ci` and `npm test`, produces the production artifact, records build identity and SHA-256, and uploads a 90-day GitHub Actions artifact. It remains unstaged and uncommitted; an actual GitHub Actions run and runner compatibility remain unverified. The existing GitHub Pages workflow remains unchanged. The later [production workflow proposal](production-workflow.proposed.yml) is separately gated and must not be activated before cutover approval.
## Cloudflare limits and retention

Cloudflare documentation reviewed 2 December 2026 states that requests served as static assets are free, while Worker-script invocations use Workers pricing. The Workers Free limit is 20,000 static files per version and 25 MiB per file; Worker versions are retained for 30 days. The local artifact contains far fewer files and its largest file is approximately 1.3 MiB. Verify the actual account plan and current limits before cutover. Retain a known-good artifact separately because neither Cloudflare version history nor the proposed 90-day GitHub Actions artifact is a permanent backup.

Sources: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ ; https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/workers/authorization/workers/
## Production environment and credentials

Founder action before activation:

1. In GitHub repository **Settings → Environments**, create `cloudflare-production`. Restrict deployment branches to `default`. Keep routine production deployments free of mandatory reviewers after the separately approved cutover, subject to your environment policy.
2. In Cloudflare, create a dedicated API token scoped to the existing `geneograph-landing` Worker with the narrowest Worker Editor permissions supported by the account. Cloudflare documents Editor for deployment of an existing Worker; add only permissions proven necessary by a controlled test. Do not grant route or DNS editing for ordinary deployment. Confirm account scope and expiration. Never paste the token into chat or source.
3. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as environment secrets in `cloudflare-production` using the GitHub UI. The account ID is an identifier, not the token. Do not print either secret in logs.
4. Review the inactive workflow proposal and test its build and artifact checks. Obtain separate specific approval before moving a workflow into `.github/workflows/` or enabling its deployment job. Initial Worker deployment and domain routing require separate cutover approval.
5. The old `cloudflare-preview` environment is obsolete. Do not delete it or revoke its token until you have identified every consumer, verified the successor credentials and confirmed no other process relies on them. Then remove the old environment and revoke or rotate the obsolete token through GitHub and Cloudflare. Do not remove the Worker, shared Zero Trust organization or identity provider.

## Before cutover

- Run `npm ci`, `npm test`, `npm run build:local`, local HTTP/Wrangler routing checks, then `npm run build`. Founder reviews EN/RU content, legacy legal links, assets, accessibility and simulated form success/error locally; no real form test without separate approval.
- Produce and retain a production `bin/` archive with SHA-256, full Git revision, nearest reachable `vMAJOR.MINOR.PATCH` tag and distance. The workflow proposal uploads an immutable GitHub Actions artifact with finite retention; copy the approved known-good artifact to a durable protected location before expiry. An unstaged working tree is not identified by the Git revision alone.
- Confirm registrar and authoritative records, complete zone export, DNSSEC/DS coordination, GitHub Pages binding and TLS, form provider and hosting disclosures, Worker token permissions, deployment records, costs and rollback mechanics. Record exact pre-change values privately where needed.
- Obtain explicit founder approval for the initial production deployment and for each proposed DNS, nameserver or routing change. A successful local dry run is not evidence that the remote deployment works.

## Cutover and rollback outline

After approval, follow the reviewed exact DNS and domain-binding order; preserve mail and unrelated records. Coordinate parent DS and nameservers with the registrar. Confirm authoritative resolution and TLS, then check live English and Russian pages, legal paths, source access, links and separately authorized controlled form behavior. Record timestamps, artifact digest, Git revision and Cloudflare deployment/version IDs.

On failure, stop further changes. Restore the recorded DNS and GitHub Pages configuration in the reviewed order, accounting for custom-domain conflicts and propagation. Restore a verified known-good Worker version if one exists, and revert repository release state so subsequent automatic deployment cannot restore the failed release. Verify live DNS, TLS and both locales. A Worker rollback cannot restore DNS or GitHub Pages binding. Rehearsal and exact recovery timing remain unverified.

The proposed pre-deployment default-head check reduces stale deployments but is not atomic with the remote upload: `default` can advance during deployment. Its post-check must flag that case, and the newer queued run must be verified. Test this behavior before activation rather than claiming an absolute stale-deployment guarantee.

## Verification evidence

On 2 December 2026 local Wrangler tests of both local-test and production artifacts returned 200 for `/` and `/ru/`, 307 for `/privacy.html` and `/ru/licenses.html` to their extensionless paths, and 404 for a missing page. The local-test root returned `X-Robots-Tag: noindex, nofollow`; production did not. Browser-level fragment behavior and hosted production checks remain pending. `npm test` passed production byte parity, local form isolation, local links and build identity. `wrangler deploy --dry-run` passed for the production artifact.

A local candidate archive is at `tests/temp/landing-candidate-20261202.tar`, SHA-256 `0564efe2084851274ed658491147995c55d4833dc5488e4f4ff0ee6de355c4eb`. Its Git metadata records revision `733cc919751d1922a77b5d0827100450dad1a235`, tag `v0.1.0`, distance 15; the source tree was dirty, so the revision is not a complete provenance record. This local file is mutable and is not the final immutable release artifact. Retention and rollback rehearsal remain pending.
