# Android field release · November 28, 2026

- Branch `codex/android-field-release-2026-11-28`, linked worktree `~/.codex/worktrees/android-field-release/Engineering`.
- Base `6c1ec500a77273f245de8500ee8a8e8ff048eb19`. Bundle source `4fd45c6b8dd0fd9ea71618c298b29d32af3ab392`.
- Candidate 1.0.1 (10001), application ID `org.watershed.pawatershedwatch`. Unsigned bundle SHA-256 `645367b85f1cc6d2e8b3bd0723a3cfc7f2ecaf4bdf30db79b1da8075a2d00bef`. Upload signing requires the owner's local keystore. Play currently lists 1.0.0 (10000) for internal testing. The closed test has zero opted-in testers and the account needs 12 continuously opted in for 14 days. An actual closed-test link becomes available once that track is configured.
- Local evidence is in `~/Desktop/Watershed Watch/Evidence/Android Field Release/`. The site-picker and Visit Details screenshots use the isolated Android emulator. Any catalog labels in that folder are engineering evidence.

## Field results

| Check | Result |
|---|---|
| BLU B1661V, Android API 36 | The earlier implementation chose GPS alone when enabled. GPS returned no position before its 15-second timeout while network and fused providers had device positions. The candidate uses enabled providers concurrently, prioritizes current fixes at or within 20 m and shows the best usable result at timeout. The real device returned a 100 m network fix initially and a 100 m fused fix on the pinned candidate. Field-quality satellite accuracy remains unverified. |
| Live Firebase | Authenticated Android Firestore server read passed. The active catalog went from one entry to zero during verification. Independent server read also found zero at the final check. Deployed Firestore rule source matched Git and accepts 0.3.0. No live scientific submission or activation was performed. |
| BLU, isolated Firebase | Four final instrumented checks passed. A separate normal journey reached `PENDING_REVIEW` with server readback and idempotent re-submit. The correction journey verified the registration email through the emulator, exercised sign-out and sign-in, password-reset delivery, profile initialization and update, offline and reopened Room draft, exact Fahrenheit entry, Firestore acknowledgement, a validation-requested correction and unchanged revision 1. These checks used the native repositories. Live human reviewer-to-Android correction remains unverified. |
| Android emulator, API 37 | 11 Room/repository instrumentation checks passed, including the 6→7 migration. Permission denial and Location switched off each produced the expected status. Its app UI force-stopped and reopened offline, then resumed the original Step 2 draft. |
| Gradle | 48 unit tests passed. Debug, instrumentation APK and minified release AAB built. Both lint variants passed with zero errors and three existing warnings. |
| Shared emulator tests | 110 contract and 18 QC review tests passed with zero failures or skips. QC tests exercise review decisions against an isolated Firestore instance. |

## iOS and Android parity

Compared the current iPhone 17e Simulator first-launch screen against Android onboarding, home, Visit Details, and large-text dark sign-in. Both use the same brand mark, workflow order and scientific vocabulary. Android keeps Material controls, system back navigation, clear field permission recovery and a draft state that distinguishes local persistence from server acknowledgement. The labels and touch controls remained available at the captured large-text setting. A full TalkBack walkthrough and a wider parity pass remain open.

Android now orders candidate sites by distance and marks the nearest when location is usable. The Android picker remains a native searchable list. iOS also offers a map. Site proximity and a captured visit location are distinct. Android registration uses email and password. Existing iOS sign-in options are independent. Both submit the versioned observation payload and preserve earlier scientific revisions. Native photos are gated on the private Storage and independently reviewed moderation flow.

## Play preparation

Candidate release notes: “Improves location capture and shows position accuracy. Nearby monitoring sites appear first when location is available. Draft and submission status more clearly show when work is saved on the phone and when Firebase has confirmed it.”

Draft listing short description: “Record stream observations and water quality measurements in Pennsylvania.”

Draft full description: “Watershed Watch helps field teams record and review water quality observations in Pennsylvania. Choose a monitoring site, capture the collection time and position, and enter stream conditions and the readings you measured. Save or resume field drafts offline and synchronize when connected. A private review workflow shows receipt, validation and correction status. Account access and the available monitoring sites are managed by the project.”

Declare location when the app is in use to order sites and capture position and accuracy for a record. The app accepts an approximate permission grant and records the accuracy it receives. The manifest declares neither background location nor camera or microphone access. Firebase Auth, Firestore, Functions and App Check support account identity, private storage, application features and abuse prevention. Verify SDK-specific data categories, ownership and public policy wording before completing Play declarations. The owner must supply the real testing roster, support contact, reviewer access instructions for a legitimate account, verified web deletion URL and data-retention language, and audience and ratings declarations. Use current app screenshots without private data. The store listing also requires the app icon and feature graphic.

## Integration

Review the Android PR against the integration head, resolve overlap in Android source only, and run native mobile CI. Coordinate with the catalog owner to activate a verified site before live field acceptance. Keep shared deployments, publication, primary-branch integration and iOS release in the shared lane.
