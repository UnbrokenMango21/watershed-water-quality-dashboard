# Engineering Ledger

Shared ownership record for concurrent work by Claude and Codex. Read this before starting, update it when you start or finish a workstream. Opened 2026-11-28.

## Ownership

| Area | Owner | Notes |
| --- | --- | --- |
| Public website and dashboard (`public-dashboard/`) | Claude | Includes the Gallery page and dashboard loading. |
| QC Console (`web/`) and its authentication | Claude | |
| Shared contracts: schema, `firebase/firestore.rules`, `firebase/storage.rules`, `functions/`, `publication/` | Claude | Codex may implement the Android side of an agreed contract but does not change the contract itself. |
| Shared media architecture (photo attachments, gallery moderation) | Claude | See `docs/FIELD_PHOTOS_DESIGN_2026-11-28.md`. |
| iOS app and iOS release | Claude | |
| Repository presentation (README, docs index) | Claude | |
| Android app (`Phone App/Android App/`), GPS, Android testing and Android release preparation | Codex | |

## Rules

- One writer per checkout. Use a separate linked worktree of this repository for each workstream (`git worktree add`), never a second clone.
- Never overwrite, stash or reset another agent's uncommitted work. If a checkout is dirty and not yours, leave it.
- No cloud deploys that touch the other agent's area, and no changes to Firebase rules, functions or live data without the owner's agreement and Parth's approval.
- Open a pull request per workstream; the owner merges.
- Record each finished item below with commit, test and result.

## Live state (2026-11-28 20:40 ET)

| Item | State | Evidence |
| --- | --- | --- |
| `main` | dc088d6 | PRs #65 (website, 6772754) and #66 (README) merged |
| Website | watershedwatch.app serving 6772754 | Rollout 19:33 ET; /, /research, /gallery, /dashboard return 200 |
| QC Console | review.watershedwatch.app at 6c1ec50 | Unchanged tonight |
| iOS | TestFlight 1.0.0 (19); App Store version 1.0 draft with build 19 | Not submitted |
| Android | Play internal testing 1.0.0 (10000) live; 1.0.1 (10001) signed locally, draft internal release (Codex) | PR #67 open as draft |
| Site catalog | No active sites; SITE-SYNTHETIC-001 set inactive 19:35 ET | Firestore console |
| Firestore rules / functions | Rules from 27e12fe, functions Node 24 | Deployed 2026-11-28 |

## Workstreams

| Started | Owner | Branch / worktree | Scope | Status |
| --- | --- | --- | --- | --- |
| 2026-11-28 19:15 | Claude | `final/research-site-2026-11-28`, `final/readme-2026-11-28` | Research-led website, Research and Gallery pages, title case, README reconciliation | Done: 6772754, dc088d6 |
| 2026-11-28 20:00 | Claude | none | Live screenshots, delivery folder, App Store draft metadata | Done; iOS submission waits on Parth |
| 2026-11-28 | Codex | `codex/android-field-release-2026-11-28` (PR #67) | Android 1.0.1 (10001): location, offline drafts, confirmed sync; signing and internal upload | In progress |

## Open handoffs to Codex

- Android reads `siteCatalog` with `active == true`. Synthetic `TEST-` sites are being set inactive in the live dev project, so the picker may show an empty list until real sites are imported. The empty state should say so plainly and offer the existing site-proposal path.
- Photo attachments: keep the native attachment entities dormant until the server moderation pipeline is agreed. Do not enable uploads from Android on your own.
