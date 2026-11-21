# iOS 1.0 human release checklist

**Status at 2026-09-28 12:32 UTC:** PR #42 tested source `b9580c9` merged as `1da94e0`; PR #44 merged as `8ef5684`; PR #45 added documentation only at current integration `1ac4347`. Combined PR #34 checks at exact head `1ac4347` were incomplete: 11/15 passed, iOS native and Swift CodeQL were running, one CodeQL result was neutral, and the GitHub Advanced Security AI scan failed before analysis because its requested model was unsupported. **Live Firebase readiness for the iPhone test: NO.** This blocks completion of live-device verification; it does not make scientific publication a prerequisite for an internal TestFlight candidate. PR #34/main promotion and public submission remain blocked. Refresh evidence after integration CI settles and at any later release SHA.

## Before signed internal TestFlight upload

These gates select and verify the candidate binary. Physical-device, live Firebase/reviewer, and real scientific publication checks follow upload; scientific publication is not a prerequisite for internal TestFlight.

- [ ] Obtain the full UltraReview report. Record each of the five finding IDs, exact text, source location, disposition, and verifying evidence. The release checkpoint had **0/5 accounted**; do not describe this as a clean review.
- [ ] Review the intended merged source, PR #44's diff/checks/reviewer decisions, and the exact full release SHA. PR #34 remains draft and must not be merged to `main` under this checklist.
- [ ] Require combined PR #34 CI and the iOS release test/archive checks to pass on the exact selected SHA. The 2026-09-28 12:32 UTC snapshot at `1ac4347` was incomplete; it is historical evidence, not a pass for a later candidate. Android product/release work remains deferred and normal PR CI does not include Android native checks.
- [ ] Confirm both Xcode configurations at the selected SHA declare bundle `org.centralpawatershed.mobile`, version `1.0.0`, and build `17`. Record the full SHA and release ref.
- [ ] Recheck App Store Connect availability for `1.0.0 (17)` and confirm required signing/upload credentials are configured. The last documented query at 2026-09-28 11:42 UTC found no upload or processed build; refresh before dispatch.
- [ ] For the existing release workflow, explicitly supply `release_ref`, matching full `expected_sha`, `marketing_version=1.0.0`, and `build_number=17`. Checked-in defaults still target `0.1.0 (13)` and an older release ref. Dispatch only after the source, CI, version/build, and signing gates above pass.

## After upload: internal device and live-service verification

- [ ] Confirm the uploaded build processes and is available to the intended internal group. Install that signed build on the physical iPhone and complete the existing [physical-iPhone runbook](PHYSICAL_IPHONE_HAPPY_PATH_2026-09-28.md). Attach actual device evidence; simulator success is not physical-device proof. Check sign-in, durable draft after relaunch, controlled test submission, and private readback.
- [ ] Resolve the live Firebase readiness gate before claiming a successful live iPhone workflow: verify required custom claims and reviewer Auth linkage, then verify deployed rules and QC source. Readiness remains **NO** until evidence is recorded. Keep reviewer identities and evidence private.
- [ ] Complete real reviewer sign-in and revision-aware readback. A controlled test record may verify workflow behavior but must not be represented as environmental science.

## Separate final scientific-publication gate

- [ ] Verify exact ArcGIS authoritative item scope and every public-view schema/capability before publishing. Publish only an authorized, provenance-cleared non-test observation after independent human scientific review; approval is not publication success.
- [ ] Read the approved revision back through the private service, anonymous public views, and dashboard; verify retry/idempotency and privacy. If no eligible observation or authorization exists, leave public views empty. Do not use controlled tests or unresolved-provenance history as public evidence.
- [ ] Keep PR #34/main promotion and public App Store submission **blocked** until combined CI is final, live/device and reviewer gates pass, the scientific publication gate is resolved, and final independent release review is recorded.

## Before public App Store submission

- [ ] Recheck the privacy worksheet, policy owner and public URL, support channel, legal entity, store privacy declarations, and listing copy with their owners.
- [ ] Capture current, real, redacted iOS screenshots from the selected release build. Do not use dashboard demo/empty captures as iOS app screenshots or use placeholder templates.
- [ ] Verify public dashboard views are anonymous, query-only, and exactly allowlisted. Keep the dashboard empty if no approved public observation exists; do not promote demo records as monitoring data.
- [ ] Refresh this repository's README, metric ledger, portfolio text, screenshot attribution, and release notes against the final release SHA. Preserve the 300-hour figure as a **planning target**; claim worked hours only from reconciled dated records.
- [ ] Perform final independent human review and record the release decision. A green build or approved observation alone does not prove a completed public release.
