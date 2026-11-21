# Ambitious happy-path implementation — 2026-11-08

## Goal and scope

A collector can follow one sampling event from an accurately reviewed iPhone draft through independent QC and into an accurate, public-safe dashboard, without losing original values, units, analysis provenance or revision history.

The `be-ambitious` skill is installed at `/Users/parth/.agents/skills/be-ambitious`. This work reuses the existing website worktree on `codex/ambitious-happy-path-2026-11-08`, retaining its website/motion commits and merging current `origin/main` (`eb8fd3c`) without rewriting either history. Synced ChatGPT project reference files are untouched.

## Ambition selected

- **Altitude:** (1) verify the existing iOS → validation → QC → publication → dashboard path; (2) repair demonstrated failures or misleading handoffs in that order; (3) retain repeatable automated checks that exercise the repaired path.
- **Depth:** start with native UI interactions, persisted revisions and measurements, real reviewer API requests, the publication transform, and the public adapter. Use Xcode/XCTest, Firebase emulators, browser interactions and existing contract tests. A professional would verify the joins and failure boundaries, rather than accept independent builds as proof of integration. The outside judges are executable assertions and observed browser/native behavior.
- **Range:** deferred; current evidence calls for lifecycle and data-integrity work within the existing architecture.

## Access

Available: source/history for all three surfaces, Xcode and iOS simulators, local Firebase emulators, backend/publication contracts, browser automation and public ArcGIS view endpoints. Native and browser tests must use isolated synthetic observations. No synthetic observation may enter live publication.

Separate live acceptance gates: physical iPhone collection, an independent authorized human's scientific decision, provenance-cleared real observations, and an explicitly enabled/configured live publisher. Local evidence cannot satisfy those gates.

## Rewritten task

```text
Trace Watershed's happy path in order: iOS field collection and laboratory completion,
server validation, independent QC, approved-only publication, and the public dashboard.
Use the actual source and stored payloads. Reproduce concrete gaps, fix them in the
existing applications, and keep the original readings, units, analysis details and
revision history intact. Make every handoff understandable to its user. Add repeatable
checks for the gaps found. Verify with native UI tests, Firebase emulator assertions,
publication/adapter contracts and real browser interactions. Pass means the same
synthetic sampling event retains its values and lineage through the local workflow,
public views expose only allowed fields, and populated dashboard interactions preserve
map state. Report actual failures and distinguish local proof from live acceptance.
```

## Implemented changes

- iOS review separates site observations from the method and edits them at the correct step. Optional missing numbers and method details no longer look like blocking errors. Laboratory results show their analysis stage, method, instrument, time and any field exception before submission locks the revision.
- QC records distinguish approval, publishing, publication failure and completed publication. The decision receipt links back to the reviewed record and explicitly says approval is not publication.
- Dashboard search and watershed filters change the existing site layer's visibility rather than recreating the ArcGIS view. Filtering out the selected site clears its details and download action.
- CSV now separates `site_id` and `site_code` and includes the public opaque `observation_id`; collection time, canonical values and units remain intact.
- The native laboratory fixture continues through the actual QC browser and publisher orchestration, then the real public adapter and dashboard browser. Only ArcGIS transport is substituted locally. An uncleared TEST site must first fail the publication gate, and duplicate publication must be idempotent. Submitted revisions and measurements must remain unchanged.
- A dedicated pull-request/manual CI workflow runs the same full local happy path and retains its evidence. CI execution is not claimed until it actually runs remotely.

## Reproduce

```bash
npm ci
npm ci --prefix web
npm ci --prefix public-dashboard
npx playwright install chromium
bash scripts/dev.sh happy-path
```

Xcode, an available iPhone simulator runtime, Node 22 and Java 21 or later are required. `CHROMIUM_PATH` may select an installed Chromium browser. `IOS_UI_DEVICE_TYPE` selects a simulator type; the CI workflow uses iPhone 17 Pro on the existing Xcode 26.6 release toolchain. `HAPPY_PATH_OUT` selects a local evidence directory; by default it is a new temporary directory. The native test suite always runs before the browser continuation. Do not select a subset that omits `testDeferredLaboratoryResultsStayOnSameSamplingRecord`, since its submitted observation is the input to the continuation.

The local publication test temporarily clears its synthetic site **inside the emulator**, writes through an in-memory ArcGIS substitute, intercepts the browser's public-view requests, and restores the original emulator site afterwards. It never enables the live publisher or sends test measurements to ArcGIS. It proves application integration; it does not prove a live ArcGIS write, actual public-view schema configuration, an authorized scientific decision, physical-device acceptance or deployment.

## Evidence

Results and exact commands will be recorded here as work completes. Initial and post-integration backend contract/publication/provisioning checks passed. QC/dashboard typechecks, 12 dashboard adapter tests and the dashboard production build passed. Existing map-loading browser checks passed 13/13, covering normal, repeat, reduced-motion, slow, failed/hung map, source failure and navigation behavior. The live anonymous dashboard remained correctly empty; an axe scan found no serious/critical accessibility issues in that state.

The first native run passed laboratory save/relaunch/completion/submission, account verification and name-change/draft persistence. Its status-card assertion and large-text GPS fixture failed; receipt in the emulator was confirmed separately. The status card now has an explicit accessibility identifier, and each test sets its own accurate GPS proxy rather than inheriting a simulator fix across runner restarts. The affected native flows and browser continuation are being rerun; initial failures are not counted as passes.
