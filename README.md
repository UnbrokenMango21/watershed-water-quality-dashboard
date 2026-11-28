# Watershed Watch

![Watershed Watch](brand/logo/watershed-watch-horizontal.svg)

Watershed Watch is a water quality monitoring system for Central Pennsylvania streams, built for a Penn State watershed research program. Field collectors record stream visits in native phone apps. Every submission is checked on the server and reviewed by a person before anything can reach the public. Approved readings are published through ArcGIS to a public website and dashboard that never see collector identities, reviewer notes or private workflow data.

The point of the design is a field record whose history can be trusted: what was originally entered, what changed, who reviewed it and what was approved for publication.

No readings have been published yet. Test observations stay private and are never published.

## How a reading becomes public

```mermaid
flowchart LR
  IOS["iPhone app<br/>SwiftUI"] --> FB
  AND["Android app<br/>Kotlin + Compose"] --> FB
  FB["Firebase Auth +<br/>private Firestore<br/>immutable revisions"] --> VAL["Server validation"]
  VAL --> QC["QC Console<br/>private, web/"]
  QC -->|request correction| FB
  QC -->|human approves<br/>current revision| PUB["Server publisher<br/>publication/"]
  PUB --> AGS["Private ArcGIS<br/>service"]
  AGS --> VIEWS["Restricted anonymous<br/>public views"]
  VIEWS --> SITE["Public website<br/>and dashboard<br/>public-dashboard/"]
```

1. A collector records a visit in the app: site, GPS fix, method, conditions and whatever was measured. Drafts are saved on the device first.
2. Submitting freezes that revision. Firestore security rules stop collectors from changing it or from writing validation, review, audit or publication fields.
3. A Cloud Function validates the revision against versioned rules in `config/` and moves it to review. Findings inform the reviewer and never change what was entered.
4. A reviewer in the QC Console approves, requests a correction with a reason, or rejects. A correction creates revision N+1 and keeps revision N. Decisions on a stale revision are refused.
5. Only the current approved revision is eligible to publish. Approval and successful publication are separate states. The publisher runs on the server and is switched off until the first authorized publication.
6. The public site reads only anonymous, query-only ArcGIS views whose fields are checked against an exact allowlist. Anything unexpected fails closed. Production never falls back to demo data.

Scientific contract (schema 0.2.0, October 2026 supervisor directive): no numeric measurement is required, including water temperature. Weather conditions, water color and flow condition are required before final submission and each allows Unknown. Builds on the 0.1.0 contract keep their original rules until they are retired. See [`config/collection_protocol.json`](config/collection_protocol.json) and the [scientific schema reconciliation](docs/SCIENTIFIC_SCHEMA_RECONCILIATION_2026-10-15.md).

## Current status

Evidence classes: **VERIFIED_THIS_SESSION** means run on 2026-11-28 against commit `6d353f0` in a Linux container. **LIVE_VERIFIED** means read from the live service on 2026-11-28. **HISTORICALLY_TESTED** means recorded in a dated repository document. **SOURCE_PRESENT** means the code exists but was not exercised here. **HUMAN_GATE** means it waits on a person's decision or action. **UNKNOWN** means not established.

| Surface | State | Evidence |
| --- | --- | --- |
| iPhone app | Version 1.0.0 (17) is in TestFlight internal testing, built from tag [`ios-1.0.0-b17`](https://github.com/UnbrokenMango21/watershed-water-quality-dashboard/tree/ios-1.0.0-b17) (2026-09-28). That build predates schema 0.2.0. The iOS source has nine later commits, including the 0.2.0 site observations and lab entry; it still carries build number 17 and has no later release tag. Not in the App Store. | HISTORICALLY_TESTED ([metrics ledger](docs/PROJECT_METRICS.md)) |
| iPhone acceptance | A recorded physical-device run of collect, review, correct and approve on live test accounts. | HUMAN_GATE |
| Android app | Kotlin and Jetpack Compose source, version 1.0.0. Not distributed: no Google Play listing and no download. | SOURCE_PRESENT |
| Firebase backend | Security rules, indexes and Cloud Functions (validation trigger, profile and access callables, gated publisher). Rules and the validation function were deployed to the development project in September 2026. | SOURCE_PRESENT, HISTORICALLY_TESTED ([release gates](project-control/RELEASE_GATES.md)) |
| Contract and publication tests | `test:contracts`: 80 tests, 77 pass and 3 are skipped because they need the Firebase emulators. `test:publication`: 19 of 19 pass. Provisioning privacy unittest: 2 of 2 pass. | VERIFIED_THIS_SESSION |
| Emulator suites | Firestore and Storage rules, validation, review, trigger and profile suites. Not run here because they need Java and the Firebase emulators. | HISTORICALLY_TESTED |
| QC Console (`web/`) | Typecheck and production build pass. Deployed to development for authorized reviewers in September 2026. A real reviewer's sign-in and decision are still to be recorded. | VERIFIED_THIS_SESSION (build), HISTORICALLY_TESTED (deploy), HUMAN_GATE (reviewer) |
| Public website (`public-dashboard/`) | 12 of 12 adapter tests, typecheck and production build pass, producing the seven pages below. The flagship pages on this branch are a draft awaiting visual review and are not deployed. | VERIFIED_THIS_SESSION (build), HUMAN_GATE (visual review, deploy) |
| Development dashboard | The [development deployment](https://public-dashboard-dev--central-pa-watershed-dev.us-central1.hosted.app/) answered HTTP 200 on 2026-11-28. Which commit it serves was not checked. | LIVE_VERIFIED (reachable), UNKNOWN (version) |
| ArcGIS public views | Four anonymous views (sites, observations, measurements, latest conditions) each returned a count of 0 on 2026-11-28. | LIVE_VERIFIED |
| Publisher | `ENABLE_ARCGIS_PUBLICATION_FUNCTION` defaults to off. Activation needs an item-scoped ArcGIS credential and owner approval. | SOURCE_PRESENT, HUMAN_GATE |
| First publication | Needs a provenance-cleared, non-test observation and an authorized human scientific decision. | HUMAN_GATE |

Nothing here is a scientific result yet.

## Public website

The public site is the Next.js app in `public-dashboard/`. Structure, components, photographs and build steps are in [docs/website/WEBSITE.md](docs/website/WEBSITE.md).

| Route | Purpose |
| --- | --- |
| `/` | What Watershed Watch is, the four steps from stream to map, a live line saying what the public record holds, and field photographs |
| `/dashboard` | The interactive ArcGIS map, site list, site detail and time series, reading only the public views |
| `/how-it-works` | The path from the phone app through checks, human review and separate publication, and what stays private |
| `/about` | Who it is for, what it is not, where the map data comes from and current status |
| `/get-the-app` | Distribution status for iPhone and Android, from `public-dashboard/lib/site/distribution.ts` |
| `/privacy` | What the website, dashboard and field app collect, and what gets published |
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
| [`scripts`](scripts) | `dev.sh` command wrapper plus provisioning, verification and seeding tools |
| [`.github/workflows`](.github/workflows) | CI, CodeQL, dashboard visual QA and TestFlight release workflows |
| [`docs`](docs/README.md) | Architecture, runbooks, design system, roadmap and dated records |
| [`project-control`](project-control) | Release gates, test matrix and evidence index |
| [`submission`](submission) | Curated semester hand-in material and the archived brand package |

## Run the checks

Requirements: Node 22. Java 21 or newer for the Firebase emulators. macOS with Xcode for iOS. The Android SDK for Android.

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

## Stack

SwiftUI and SwiftData. Kotlin and Jetpack Compose. Firebase Authentication, Firestore, Cloud Functions (Node 22) and App Hosting. Next.js and React. ArcGIS Maps SDK for JavaScript, Calcite and ArcGIS Online hosted feature services. GitHub Actions and CodeQL.

## License

[MIT](LICENSE)
