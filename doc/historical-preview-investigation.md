# Superseded hosted-preview investigation

The founder removed hosted previews from the approved landing architecture on 2 December 2026. This record is historical; it does not prescribe current deployment behavior.

A temporary Worker-specific preview-only Cloudflare Access application restricted sign-in to the founder through One-time PIN. Anonymous requests for stable and unique URLs redirected to Access. The founder reported successful sign-in, English and Russian rendering, legal links, assets, and mock form success and error behavior. The landing artifact excluded live form endpoints and keys. These results established technical feasibility, not production readiness.

A proposed PR-triggered workflow conflicted with the `default`-only GitHub environment rule because GitHub evaluates the workflow run ref. A possible `workflow_run` design required careful artifact provenance, untrusted archive handling, stale-run checks, cleanup races and separation of credentials from PR-controlled code. This design was not implemented or activated and is superseded by founder-led local review and default-only production deployment.

On 2 December 2026 the preview URLs were disabled; anonymous requests to all four stable and unique URLs returned 404, and the founder confirmed the prior authenticated browser could no longer see either preview. Both preview instances were deleted before the Worker-specific Access application was removed. The landing Worker and shared Zero Trust identity providers were retained. No production DNS changes were made.
