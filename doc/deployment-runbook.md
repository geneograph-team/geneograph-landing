# Cloudflare deployment and rollback runbook

The landing is served by the `geneograph-landing` Worker (Cloudflare Workers Static Assets) on the apex domain `geneograph.com`; the separate prototype stays on GitHub Pages at `demo.geneograph.com`. Pushes to `default` deploy production automatically; pushes to `stage` deploy the [stage preview](#stage-preview). The finished migration from GitHub Pages, with its DNS inventory, run identifiers and verification evidence, is recorded in the [cutover history](cloudflare-cutover-history.md).

## Routine deployment

Push reviewed changes to `default`. The [Cloudflare workflow](../.github/workflows/validate-landing.yml) validates the same immutable artifact used for upload, including Git revision and tar checksum, with serial workflow execution. Manual dispatch from `default` retries deployment; do not dispatch an old revision. Other refs skip the build and deploy jobs. The `cloudflare-production` environment must allow `default`; remove mandatory reviewers for routine automatic deployment only with founder approval. The production token remains scoped to this Worker, with no DNS or route writes. The configuration deliberately omits both `route` and `routes`, preserving dashboard-managed custom domains (see [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) and [Worker roles](https://developers.cloudflare.com/workers/authorization/workers/)). Keep workers.dev and preview URLs disabled. Do not introduce routes in CI.

Check each production run after merge, including build, artifact verification, deploy and metadata. Compare the active Worker version, domain, DNS and live pages; preserve the preceding known-good version. A successful upload is not a browser or form test. Failure after upload can mean a new version is already serving; inspect remote state before retrying. The stale-head check is not atomic; pushes during upload can advance default. Check the newest default run actually deployed; if concurrency or reruns leave it pending or skipped, dispatch the current revision again. Do not broaden CI credentials just to fix an unexplained permission error.

## Production environment and credentials

The founder configured `cloudflare-production` and its secrets; the manual deployment succeeded. Independently verifying GitHub environment settings and secret names is still blocked by connector access. Restrict to `default`, keep administrator bypass disabled, and remove required reviewers when routine automatic deployment is approved. Verify token scope and expiration; rotate before expiry without printing or sharing values. Keep Cloudflare infrastructure-administration credentials separate from CI. No DNS Write or Workers Routes Write is needed by routine CI. Shared Zero Trust settings remain unchanged.

## Preserve release artifacts

Download both ZIPs from the verified manual run and retain in protected long-term project storage outside the checkout:

| Artifact | ZIP SHA-256 |
| --- | --- |
| [Build 15640981895](https://github.com/geneograph-team/geneograph-landing/actions/runs/46945732898/artifacts/15640981895) | `4e3f73d8508ef479545ff1cae0a63afea64b7fa57c0878e3925f20d8fc896a79` |
| [Deployment evidence 15641741493](https://github.com/geneograph-team/geneograph-landing/actions/runs/46945732898/artifacts/15641741493) | `2fbf1584641d47fae3511ebe2c433f4f3668d173adab9ba266af945d829f6201` |

Both expire on 2 March 2027 at 18:57:54 UTC. Check each original ZIP's SHA-256, extract into a disposable local directory, verify the inner `landing.tar` against `landing.tar.sha256`, and match the build-info revision to the successful run. Retain the deployment metadata and original ZIPs alongside the original DNS export. Retain the first verified automatic run too:

| Artifact | ZIP SHA-256 |
| --- | --- |
| [Build 15640604602](https://github.com/geneograph-team/geneograph-landing/actions/runs/46949423544/artifacts/15640604602) | `1cb08812f19f0e49d3e437a250bbf145b4dce62c70011b95a0d7d5fadefc6805` |
| [Deployment evidence 15642143378](https://github.com/geneograph-team/geneograph-landing/actions/runs/46949423544/artifacts/15642143378) | `4e81924e7463ff23433300a70ced3e6979d5f8ff19e8ea381bd421634dc0cb31` |

These expire on 2 March 2027 at 19:15:10 UTC. Long-term storage and independent archive extraction have not yet been confirmed.

## Rollback

**Worker version:** If a later upload regresses the landing, inspect the active version in Cloudflare and the corresponding CI run. With founder approval, roll back to the verified known-good version through the dashboard or `npx wrangler rollback <version-id>` (confirm Worker and version). Verify the domain binding and live site, then revert the offending source change on default to avoid reintroducing it. If the known-good version expires, rebuild from the recorded revision or deploy the verified retained archive using its matching configuration. Do not roll back to retired previews or placeholder versions. Record the new deployment and active version.

**Hosting fallback:** Preserve the original zone export and GitHub Pages domain/TLS settings. If the Worker cannot be recovered, prepare a separately approved disaster-recovery PR restoring the archived Pages workflow from `484087556a1b4283dd897198d544e7888c23bebb` and the known-good landing content; confirm the hosting settings and validated artifact before running it. With founder approval, detach only the apex custom domain, verify its managed record is gone, and restore the former GitHub Pages apex records as DNS-only with TTL 900: A `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` and AAAA `2606:50c0:8000::153` through `2606:50c0:8003::153`. Do not change the demo CNAME, MX, TXT, nameservers or DNSSEC. Verify public DNS, HTTPS, EN/RU and legal routes, demo and mail; if Pages has been unpublished, restore its deployment and verified custom-domain binding first in a safe coordinated order. A Worker rollback cannot restore DNS or Pages settings. A Worker version switch was rehearsed on 2 December 2026 (see the [cutover history](cloudflare-cutover-history.md#rollback-rehearsal)); recovery timing and DNS fallback remain unrehearsed. Keep the stable Cloudflare version and archived artifact as the primary recovery path.

## Cloudflare limits and retention

Cloudflare documentation reviewed 2 December 2026 states that requests served as static assets are free, while Worker-script invocations use Workers pricing. The Workers Free limit is 20,000 static files per version and 25 MiB per file; Worker versions are retained for 30 days. The local artifact contains far fewer files and its largest file is approximately 1.3 MiB. Verify the actual account plan and current limits when they matter. Retain a known-good artifact separately because neither Cloudflare version history nor the proposed 90-day GitHub Actions artifact is a permanent backup.

Sources: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ ; https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/workers/authorization/workers/

## Stage preview

Approved 4 December 2026 and converted to a stage preview on 11 December 2026. The [stage workflow](../.github/workflows/deploy-stage.yml) and configuration are separate from the production deployment. Pushes to the `stage` branch deploy local-test output, including its non-submitting form handler and noindex response header, so changes can be reviewed before they reach `default`. The production Worker and apex domain are unaffected.

1. Configure the repository's `cloudflare-preview` GitHub Actions environment for the `stage` branch only, with environment secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Reuse the existing account ID, not the production token. Issue a dedicated deployment token with the required Workers upload permissions and restrict it to the preview Worker where supported. No DNS or route writes are needed in CI. Do not paste credentials into source or chat.
2. Push the commit to review to `stage`, or run **Deploy stage preview to Cloudflare** on `stage` manually. The workflow validates the build, retains its immutable archive, and deploys using `wrangler.preview.jsonc`. A successful first deployment creates `geneograph-preview` with workers.dev and version URLs disabled.
3. In Cloudflare, attach only `preview.geneograph.com` as a custom domain to `geneograph-preview` once that Worker exists. Cloudflare handles the custom-domain DNS record and certificate. Keep the existing apex, demo and mail records unchanged. Initial inspection on 4 December found no Worker or DNS record for this preview; check again before binding.
4. Verify HTTPS for the English and Russian homepage, Contact, Legal and resource pages. Confirm `X-Robots-Tag: noindex, nofollow` on the preview, no real form network requests on simulated submissions, and that production keeps its normal form configuration. The preview is publicly accessible to anyone with its URL; noindex is not authentication.
5. Each validated `stage` push updates the preview independently of production; pushes to `default` no longer update it. Remove the preview custom domain and disable its workflow when no longer needed, with founder approval.

Setup is pending until the dedicated environment credentials, first deployment and domain binding are confirmed. No new hosting resources or permissions have been created by this configuration change.
