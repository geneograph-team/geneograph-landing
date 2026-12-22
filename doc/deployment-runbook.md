# Cloudflare deployment and rollback runbook

The landing is served by the `geneograph-landing` Worker (Cloudflare Workers Static Assets) on the apex domain `geneograph.com`; the separate prototype stays on GitHub Pages at `demo.geneograph.com`. Pushes to `default` deploy production automatically; pushes to `stage` deploy the [stage preview](#stage-preview).

## Routine deployment

Push reviewed changes to `default`. The [Cloudflare workflow](../.github/workflows/validate-landing.yml) validates the same immutable artifact used for upload, including Git revision and tar checksum, with serial workflow execution. Manual dispatch from `default` retries deployment; do not dispatch an old revision. Other refs skip the build and deploy jobs. The `cloudflare-production` environment must allow `default`; remove mandatory reviewers for routine automatic deployment only with founder approval. The production token remains scoped to this Worker, with no DNS or route writes. The form Worker in `worker/` is bundled from the same checked-out revision, so a release archive is restored together with that revision's `worker/`, `build/languages.js` and `wrangler.jsonc`. The configuration deliberately omits both `route` and `routes`, preserving dashboard-managed custom domains (see [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) and [Worker roles](https://developers.cloudflare.com/workers/authorization/workers/)). Keep workers.dev and preview URLs disabled. Do not introduce routes in CI.

Check each production run after merge, including build, artifact verification, deploy and metadata. Compare the active Worker version, domain, DNS and live pages; preserve the preceding known-good version. A successful upload is not a browser or form test. Failure after upload can mean a new version is already serving; inspect remote state before retrying. The stale-head check is not atomic; pushes during upload can advance default. Check the newest default run actually deployed; if concurrency or reruns leave it pending or skipped, dispatch the current revision again. Do not broaden CI credentials just to fix an unexplained permission error.

## Production environment and credentials

The founder configured `cloudflare-production` and its secrets; the manual deployment succeeded. Independently verifying GitHub environment settings and secret names is still blocked by connector access. Restrict to `default`, keep administrator bypass disabled, and remove required reviewers when routine automatic deployment is approved. Verify token scope and expiration; rotate before expiry without printing or sharing values. Keep Cloudflare infrastructure-administration credentials separate from CI. No DNS Write or Workers Routes Write is needed by routine CI. Shared Zero Trust settings remain unchanged.

## Form email

The production Worker emails form submissions through Cloudflare Email Service (see [architecture](architecture.md)). It depends on settings kept outside the repository:

- **Email Sending** is onboarded for `geneograph.com`, with Cloudflare's `cf-bounce` MX, SPF and DKIM records. Do not enable **Email Routing**: it would replace the Zoho MX records.
- The two receiving addresses are the Worker secrets `CONTACT_ADDRESS` and `EARLY_ACCESS_ADDRESS`, added in the Worker's **Settings > Variables and Secrets** with the type **Secret**; deployments keep them. Both are verified destination addresses, and sending to those is free. This repository is public: never commit the addresses.
- Cloudflare Turnstile checks both forms for spam. The widget **GeneoGraph website forms** (Managed mode, hostname `geneograph.com`, no pre-clearance) is in the dashboard under **Turnstile**. Its secret key is the Worker secret `TURNSTILE_SECRET`, added the same way; after rotating the key, update the secret.
- Until all three secrets exist, the forms show their error message. Cloudflare accepts them only once the Worker has a script, so add them after its first deployment.
- Zoho Mail hosts the mailbox. Its MX, SPF and `zmail._domainkey` records and the strict DMARC record must stay.

After a deployment that changes the forms, the founder sends one contact message and one signup from the live site and confirms both arrive outside spam. If submissions fail, `npx wrangler tail geneograph-landing` shows the error code. A rollback to a version from before 20 December 2026 restores the previous form service, which works only while its keys remain active.

## Web Analytics

Production pages load Cloudflare Web Analytics through `core/analytics.js`,
without cookies, browser storage or a consent step. The beacon identifier is
the `data-analytics` attribute in the base layout; it is public by design. The
loader runs only on `https://geneograph.com`, only on the public pages and
only when the page has no query string, any fragment is a plain section link
(`#build`), and the referrer has no query string or fragment. Local-test and
stage load nothing. The demo loads its own snippet from the prototype
repository, using the separate `demo.geneograph.com` Web Analytics site
(beacon `541d195b6737412b938942ad6b8ab8ec`), also in manual snippet mode.

In the Cloudflare dashboard the `geneograph.com` Web Analytics site stays in
**Enable with JS Snippet installation** mode, so Cloudflare never injects the
snippet itself (that would also measure excluded pages and double-count).
Do not use a Cloudflare API credential for it.

After a deployment that changes analytics, check in a browser that a public
page and a section link send one beacon request, that a page with a query
string sends none,
and that visits appear under Web Analytics within a few minutes. To switch it
off, set the identifier to an empty string and deploy; to stop collection
immediately, set the dashboard site to **Disable**.

## Preserve release artifacts

Every successful production deployment publishes a GitHub Release tagged `deploy-<run id>-<attempt>` (the **Retain the deployed archive permanently** step). It holds the exact `landing.tar` that was deployed, `landing.tar.sha256` and `build-info.json` with the source revision. Releases do not expire, so a rollback never depends on 90-day workflow artifacts or 30-day Worker versions. The deployment metadata (`deployments.json`) stays only in the 90-day workflow artifact, because it carries Cloudflare account details that a public release should not.

The newest release is the latest deployment, not automatically a known-good one. After each deployment's live checks:

- **Passed:** leave the release as **Latest**; it is now the known-good rollback point.
- **Regressed:** edit that release on GitHub, tick **Set as a pre-release** and say why in its notes, so **Latest** stays on the previous known-good release.

To use an archive, download it from the release, check `landing.tar` against `landing.tar.sha256`, extract it into a disposable directory and match `build-info.json`'s revision to the release's commit.

If the release step fails after a successful deployment, the site is already live: rerun the failed job, or create the release by hand from the run's `landing-build-…` artifact before it expires.

The two cutover runs of 2 December 2026 predate this step; their workflow artifacts expire on 2 March 2027. They hold the pre-redesign site and are not needed for rolling back the current one.

## Rollback

**Worker version:** If a later upload regresses the landing, inspect the active version in Cloudflare and the corresponding CI run. With founder approval, roll back to the verified known-good version through the dashboard or `npx wrangler rollback <version-id>` (confirm Worker and version). Verify the domain binding and live site, then revert the offending source change on default to avoid reintroducing it. If the known-good version expires, deploy the archive from the **Latest** release (see above) with the Wrangler configuration of its revision, or rebuild from that revision. Do not roll back to retired previews or placeholder versions. Record the new deployment and active version.

**Hosting fallback:** Preserve the original zone export and GitHub Pages domain/TLS settings. If the Worker cannot be recovered, prepare a separately approved disaster-recovery PR restoring the archived Pages workflow from `484087556a1b4283dd897198d544e7888c23bebb` and the known-good landing content; confirm the hosting settings and validated artifact before running it. With founder approval, detach only the apex custom domain, verify its managed record is gone, and restore the former GitHub Pages apex records as DNS-only with TTL 900: A `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` and AAAA `2606:50c0:8000::153` through `2606:50c0:8003::153`. Do not change the demo CNAME, MX, TXT, nameservers or DNSSEC. Verify public DNS, HTTPS, EN/RU and legal routes, demo and mail; if Pages has been unpublished, restore its deployment and verified custom-domain binding first in a safe coordinated order. A Worker rollback cannot restore DNS or Pages settings. A Worker version switch was rehearsed on 2 December 2026; recovery timing and DNS fallback remain unrehearsed. Keep the stable Cloudflare version and the known-good release archive as the primary recovery path.

## Cloudflare limits and retention

Cloudflare documentation reviewed 2 December 2026 states that requests served as static assets are free, while Worker-script invocations use Workers pricing. The Workers Free limit is 20,000 static files per version and 25 MiB per file; Worker versions are retained for 30 days. The local artifact contains far fewer files and its largest file is approximately 1.3 MiB. Verify the actual account plan and current limits when they matter. Neither Cloudflare version history nor the 90-day workflow artifacts are permanent; the deployment releases are.

Sources: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ ; https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/workers/authorization/workers/

## Stage preview

Approved 4 December 2026 and converted to a stage preview on 11 December 2026. The [stage workflow](../.github/workflows/deploy-stage.yml) and configuration are separate from the production deployment. Pushes to the `stage` branch deploy local-test output, including its non-submitting form handler and noindex response header, so changes can be reviewed before they reach `default`. The production Worker and apex domain are unaffected.

1. Configure the repository's `cloudflare-preview` GitHub Actions environment for the `stage` branch only, with environment secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Reuse the existing account ID, not the production token. Issue a dedicated deployment token with the required Workers upload permissions and restrict it to the preview Worker where supported. No DNS or route writes are needed in CI. Do not paste credentials into source or chat.
2. Push the commit to review to `stage`, or run **Deploy stage preview to Cloudflare** on `stage` manually. The workflow validates the build, retains its immutable archive, and deploys using `wrangler.preview.jsonc`. A successful first deployment creates `geneograph-preview` with workers.dev and version URLs disabled.
3. In Cloudflare, attach only `preview.geneograph.com` as a custom domain to `geneograph-preview` once that Worker exists. Cloudflare handles the custom-domain DNS record and certificate. Keep the existing apex, demo and mail records unchanged.
4. Verify HTTPS for the English, Russian and Ukrainian homepage, Contact, Legal and resource pages. Confirm `X-Robots-Tag: noindex, nofollow` on the preview, no real form network requests on simulated submissions, and that production keeps its normal form configuration. The preview is publicly accessible to anyone with its URL; noindex is not authentication.
5. Each validated `stage` push updates the preview independently of production; pushes to `default` no longer update it. Remove the preview custom domain and disable its workflow when no longer needed, with founder approval.

Setup was completed and accepted on 11 December 2026 ([#83](https://github.com/geneograph-team/geneograph-landing/issues/83)): `cloudflare-preview` allows deployments from `stage`, the first stage deployment succeeded and the founder accepted the preview. The steps above remain the reference for recreating it.
