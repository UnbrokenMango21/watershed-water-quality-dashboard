# Watershed Watch

![Watershed Watch](brand/logo/watershed-watch-horizontal.svg)

**Stream water quality in Central Pennsylvania, collected in the field and reviewed before it is published.**

[Website](https://watershedwatch.app) · [Water Quality Dashboard](https://watershedwatch.app/dashboard) · [Research](https://watershedwatch.app/research) · [QC Console (team only)](https://review.watershedwatch.app)

Watershed Watch supports stream monitoring in the [Water Quality Management (WaQuM) Lab](https://sites.psu.edu/waqumlab/) in Penn State's Department of Agricultural and Biological Engineering. Field collectors record site visits in native iPhone and Android apps, and the lab's earlier records come in from the supervisor's workbook through the same path. Every submission is checked on the server and reviewed by a person before anything can reach the public. Approved readings are published through ArcGIS to a public website and dashboard that never see collector identities, reviewer notes or private workflow data.

The design goal is a field record whose history can be trusted: what was originally entered, what changed, who reviewed it and what was approved for publication.

Test observations stay private and are never published.

## How a reading becomes public

```mermaid
flowchart LR
  IOS["iPhone app<br/>SwiftUI"] --> FB
  AND["Android app<br/>Kotlin + Compose"] --> FB
  WB["Supervisor workbook<br/>CSV / Excel import"] --> FB
  FB["Firebase Auth +<br/>private Firestore<br/>immutable revisions"] --> VAL["Server validation"]
  VAL --> QC["QC Console<br/>private, web/"]
  QC -->|request correction| FB
  QC -->|human approves<br/>current revision| PUB["Server publisher<br/>publication/"]
  PUB --> AGS["Private ArcGIS<br/>service"]
  AGS --> VIEWS["Restricted anonymous<br/>public views"]
  VIEWS --> SITE["Public website<br/>and dashboard<br/>public-dashboard/"]
```

1. A collector records a visit in the app: site, GPS fix, method, conditions and whatever was measured. Drafts are saved on the device first. Historical lab records enter through [`scripts/import_workbook.mjs`](scripts/import_workbook.mjs): every column must map to the measurement catalog, every site must match the catalog exactly, and nothing is written until every row passes. Each row becomes an ordinary submission with its file, sheet and row recorded.
2. Submitting freezes that revision. Firestore security rules stop collectors from changing it or from writing validation, review, audit or publication fields.
3. A Cloud Function validates the revision against versioned rules in `config/` and moves it to review. Findings inform the reviewer and never change what was entered.
4. A reviewer in the QC Console approves, requests a correction with a reason, or rejects. A correction creates revision N+1 and keeps revision N. Decisions on a stale revision are refused.
5. Only the current approved revision is eligible to publish. Approval and successful publication are separate states. The publisher runs on the server with an ArcGIS app credential limited to the authoritative layer.
6. The public site reads only anonymous, query-only ArcGIS views whose fields are checked against an exact allowlist. Anything unexpected fails closed. Production never falls back to demo data.

Scientific contract: new submissions use schema 0.3.0 (supervisor email, 2026-10-20). It replaces the weather and flow choices and Water Color with Water Clarity, adds Precipitation and optional air temperature, riparian buffer and organization, and keeps every numeric measurement optional. Visual observations are required before final submission and each allows Unknown. Revisions on the 0.1.0 and 0.2.0 contracts keep their original rules until they are retired. See [`firebase/firestore.rules`](firebase/firestore.rules), [`config/collection_protocol.json`](config/collection_protocol.json) and the [scientific schema reconciliation](docs/SCIENTIFIC_SCHEMA_RECONCILIATION_2026-10-15.md).

## Current Status

Checked 2026-11-30. **LIVE_VERIFIED** means read from the live service that day; **HUMAN_GATE** means it waits on a person; **SOURCE_PRESENT** means the code exists but was not exercised for this table. Older evidence is in the [metrics ledger](docs/PROJECT_METRICS.md) and [release gates](project-control/RELEASE_GATES.md).

| Surface | State | Evidence |
| --- | --- | --- |
| Website and dashboard | [watershedwatch.app](https://watershedwatch.app) on Firebase App Hosting (Node 24), with security headers and a content security policy | LIVE_VERIFIED |
| QC Console | [review.watershedwatch.app](https://review.watershedwatch.app), team sign-in only | LIVE_VERIFIED |
| iPhone app | 1.0.0 (19) in TestFlight testing, export compliance complete. Not in the App Store. | LIVE_VERIFIED (App Store Connect) |
| Android app | 1.0.0 (10000) on the Google Play internal testing track. Not publicly listed. | LIVE_VERIFIED (Play Console) |
| Firebase backend | Firestore rules for schemas 0.1.0 to 0.3.0, Cloud Functions on Node 24 (validation, profile and access callables, account deletion, gated publisher) | LIVE_VERIFIED (deploy) |
| Site catalog | Five monitoring sites from the supervisor's catalog are active in both apps. Public names are neutral; private site names stay reviewer-only. Synthetic test sites are inactive. | LIVE_VERIFIED |
| Lab records | 103 field visits (Feb to Sep 2025, 874 measurements) imported from the supervisor's workbook under schema 0.2.0 and validated on the server | LIVE_VERIFIED |
| Publisher | Deployed with an ArcGIS OAuth app credential scoped to the authoritative layer; token check passed | LIVE_VERIFIED (deploy) |
| First publication | All 103 imported records approved by an authorized reviewer and published to the public views on 2026-11-30 | LIVE_VERIFIED |

## Public website

The public site is the Next.js app in `public-dashboard/`. Structure, components, photographs and build steps are in [docs/website/WEBSITE.md](docs/website/WEBSITE.md).

| Route | Purpose |
| --- | --- |
| `/` | Research-led introduction, the dashboard, why stream health matters, a gallery preview and links for the field team |
| `/research` | The WaQuM Lab's research themes, current projects and selected publications, with attribution |
| `/gallery` | Field photographs with captions and a full-screen viewer |
| `/dashboard` | The interactive ArcGIS map, site list, site detail and time series, reading only the public views |
| `/how-it-works` | Collect, review, publish and explore as a visual sequence, with methodology details and what stays private |
| `/about` | Who it is for, what it is not, where the map data comes from, status and acknowledgments |
| `/get-the-app` | Distribution status for iPhone and Android, from `public-dashboard/lib/site/distribution.ts` |
| `/privacy` | What the website, dashboard and field app collect, account deletion, and what gets published |
| `/accessibility` | How the site is built for accessibility, the map's limits and testing so far |

## Screens

| Public dashboard, production mode against the empty public views | QC Console with emulator test data |
| --- | --- |
| ![Public dashboard showing reference watershed geography and no published readings](public-dashboard/public/media/dashboard-today.webp) | ![QC Console record view with a sample location map, emulator test record](docs/images/portfolio/qc-console-record.png) |

Neither image is a published reading. Image sources are listed in [image provenance](docs/images/portfolio/README.md) and the [dashboard README](public-dashboard/README.md).

## Repository map

| Path | Contents |
| --- | --- |
| [`Phone App/iPhone App/PAWatershedWatch`](Phone%20App/iPhone%20App/PAWatershedWatch) | SwiftUI field app with unit and UI tests (Xcode) |
| [`Phone App/Android App`](Phone%20App/Android%20App) | Kotlin and Jetpack Compose field app (Gradle, Android Studio) |
| [`firebase`](firebase) | Firestore and Storage security rules, Firestore indexes |
| [`functions`](functions) | Cloud Functions entry point (`index.mjs`) |
| [`validation`](validation), [`profile`](profile) | Server validation engine; profile, access, discussion and site coordinate logic |
| [`web`](web) | Private QC Console for reviewers and administrators |
| [`publication`](publication) | Server-side, approved-only ArcGIS publisher |
| [`public-dashboard`](public-dashboard) | Public website and dashboard |
| [`config`](config) | Versioned contracts: collection protocol, measurement catalog, validation rules, workflow states, publication schema, brand tokens |
| [`tests`](tests) | Contract, rules, validation, review, publication, profile and brand tests |
| [`brand`](brand) | Watershed Watch logo kit and motion sources |
| [`scripts`](scripts) | `dev.sh` command wrapper, the supervisor workbook import, and provisioning, verification and seeding tools |
| [`.github/workflows`](.github/workflows) | CI, CodeQL, dashboard visual QA and TestFlight release workflows |
| [`docs`](docs/README.md) | Architecture, runbooks, design system, roadmap and dated records |
| [`project-control`](project-control) | Release gates, test matrix and evidence index |
| [`submission`](submission) | Curated semester hand-in material and the archived brand package |

## Run the checks

Requirements: Node 24. Java 21 or newer for the Firebase emulators. macOS with Xcode for iOS. The Android SDK for Android.

```bash
npm ci                           # root tools and the Firebase emulator suite
bash scripts/dev.sh doctor       # repository and toolchain identity (calls xcodebuild, so macOS)
bash scripts/dev.sh contracts    # contract, publication and provisioning privacy tests
bash scripts/dev.sh emulators    # rules, validation, review, trigger and profile suites
bash scripts/dev.sh web-checks   # dashboard tests, typechecks and builds for both websites
bash scripts/dev.sh android      # Android unit tests, lint and debug build
bash scripts/dev.sh ios          # iOS simulator tests
bash scripts/dev.sh ios-ui       # iOS UI workflow against local emulators
```

`web-checks` expects `npm ci` to have been run in `web/` and `public-dashboard/` first. All automated identities and data live in the local Firebase emulators. To preview the public site, run `npm run dev -- -p 3007` in `public-dashboard/` and open `http://localhost:3007/`.

## Privacy

- Public views exclude collector and reviewer identities, notes, private site labels and workflow IDs.
- Secrets, local environment files, build outputs and raw ArcGIS inventory stay out of Git. The tracked `.env.central-pa-watershed-dev` holds only non-secret deployment settings, and the native apps' Firebase client configuration files are tracked on purpose.
- Field photographs on the website have their metadata stripped, and their captions never name a site, landowner or exact place.

## Documentation

- [Documentation index](docs/README.md), with current and historical documents marked
- [Architecture](docs/ARCHITECTURE.md) and [publication contract](docs/PHASE12_ARCGIS_PUBLICATION.md)
- [Public website](docs/website/WEBSITE.md) and [field photographs](docs/website/PHOTO_ASSETS.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [QC Console runbook](docs/QC_CONSOLE_RUNBOOK.md) and [reviewer guide](docs/QC_REVIEWER_GUIDE.md)
- [Engineering cockpit](docs/ENGINEERING_COCKPIT.md) and [agent instructions](AGENTS.md)
- [Release gates](project-control/RELEASE_GATES.md) and [roadmap](docs/ROADMAP.md)
- [Supervisor question register](docs/SUPERVISOR_QUESTIONS.md)
- [Repository audit, 2026-11-28](docs/REPO_AUDIT_2026-11-28.md)
- [Engineering ledger](docs/ENGINEERING_LEDGER.md) for current ownership between agents

## Stack

SwiftUI and SwiftData. Kotlin and Jetpack Compose. Firebase Authentication, Firestore, Cloud Functions (Node 24) and App Hosting. Next.js and React. ArcGIS Maps SDK for JavaScript, Calcite and ArcGIS Online hosted feature services. GitHub Actions and CodeQL.

## Credits and License

Designed and built by Parth Chougule, undergraduate researcher in the WaQuM Lab, with guidance from Dr. Femeena Pandara Valappil. Field photographs come from the lab's field work. This repository is not an official Penn State or WaQuM Lab publication.

Code is released under the [MIT License](LICENSE).
