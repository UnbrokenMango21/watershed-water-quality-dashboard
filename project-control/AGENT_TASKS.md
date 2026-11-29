# Agent Task Ledger

ChatGPT/Codex is the release orchestrator. GitHub is permanent engineering truth.

| Agent | Branch/worktree | Task |
|---|---|---|
| Codex | `agent/codex/finalization-2026-09-24` | Fresh verification, release controls, submission package |
| Claude | `agent/claude/final-red-team` | Independent architecture/security/privacy/idempotency review |
| Antigravity | isolated UI/worktree | Visual/system audit assistance |

No two agents edit the same worktree. Every agent report must include branch/worktree, task, files, tests, results, commit SHA, risks and integration recommendation.

## Active supervisor-feedback continuation — 2026-10-16

- Writer: Codex, `/Users/parth/Developer/PAWatershedWatch-supervisor-feedback`, branch `feat/supervisor-feedback-2026-10-15`, baseline `02a5b24416129d93626fa04124fe1e74a0920507`.
- Ownership check: clean index/worktree; no competing build or write task; previous Claude process is exiting and holds no workspace files. Historical worktrees remain untouched. Recheck status before each change.
- Focus: reproduce and fix the iOS decimal-keyboard idle stall, complete large-text verification, align CI/release toolchains, refresh security and branch evidence, then integrate PR #52 after its gates pass.
- One heavyweight local build/simulator at a time. Cloud deployment, privileged grants, deletion, publication and Apple release require explicit approval.

Agents must not make scientific approval decisions, expose secrets, certify Workday, send final supervisor email without confirmation, submit publicly to the App Store, or perform irreversible production actions.

## Execution policy — 2026-10-16 continuation

Group related implementation/polish into meaningful batches. Use the smallest relevant development checks; preserve security/scientific/authorization/publication contracts. Reserve full simulator/browser/platform verification for affected-workflow milestones and final merge/release. Prefer final GitHub-hosted CI, one heavyweight local build/simulator, and one reused independent reviewer. Do not rerun passed suites without a relevant new change or unresolved concern.

## Android field release · 2026-11-28

Codex owns Android field collection and candidate verification in the linked `~/.codex/worktrees/android-field-release/Engineering` worktree on `codex/android-field-release-2026-11-28`, from GitHub main `6c1ec500a77273f245de8500ee8a8e8ff048eb19`. Claude owns shared site activation, Firebase, identity, media moderation, iOS and publication. Native photos stay disabled pending those gates. Preserve existing catalog and observation history. No shared deployment or main merge from this lane.

Android field candidate 1.0.1 (10001) is pinned to `4fd45c6b8dd0fd9ea71618c298b29d32af3ab392`. See [Android field release evidence](../docs/ANDROID_FIELD_RELEASE_2026-11-28.md). Live Firestore returned zero active sites on the final device and independent server checks. The shared catalog owner should confirm and activate a verified site before live field acceptance. Android did not alter catalog data. Physical location returned 100 m, outside the 20 m target.

QC follow-up: the registered designated admin email is unverified and the account has no admin claim or matching profile. Use the existing verified-email bootstrap once the owner completes verification. The historical IntelliJ 400 reproduces with collection-group scope only. The current diagnostic counts top-level submissions, passed for all 19 catalog entries, and its local launcher now propagates failures. No shared index deployment is required for that query.
