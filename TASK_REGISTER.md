# AdForge Task Register

Living document. One entry per queued task.
Status: QUEUED / IN PROGRESS / CLOSED.
Maintained by Muse (swing shift). Sequenced by the Director. Carried by fire.

| # | Task | Status | Queued | Closed by |
|---|------|--------|--------|-----------|
| 1 | `Crews.tsx:47` isDev removal — client-side `DEV_FOUNDER_RECLAIMED` / `ARCHITECT_UID_SECURE` check grants power 100000, role Founder, isArchitect true. Client-side privilege surface; its own loop after the Breadloop is closed. | CLOSED | 2026-10-11 | Claude, 2026-10-18 — override removed; isArchitect read from server-locked field only |
| 2 | `joinClanRaffle` stub removal — `components/Clans/clanRaffleActions.ts` still calls the `joinClanRaffle` GCP endpoint deleted in Sprint 21. Dead stub; open since Sprint 21. | CLOSED | 2026-10-11 | 2026-10-18 — routed to joinRaffle, errors shown on card |
| 3 | `BreadloopLobby.tsx` extraction — 287 lines, 37 over the 250-line Atomic Standard cap. Extract sub-components; no behavior change. | CLOSED | 2026-10-11 | 2026-10-18 — now 193 lines |
| 4 | `package.json` version-string removal — `"version": "0.0.0"` violates the no-version-strings canon (AdForge V1 is the permanent product identity). | QUEUED | 2026-10-11 | — |

## Rules (Vibecode Loop)

- One task per loop. One approval. One commit.
- Bugs discovered mid-loop get queued here — never fixed in place.
- The Director sequences. The executor does not self-sequence.
- Every Phase 2 plan goes to the Director through the pipe before execution.
- Every Phase 4 verification report goes to the Director before the loop closes.

## Resolved / removed from the checklist

- `notifications` Firestore subcollection rule — resolved in current main (owner-only read, zero client writes). Removed 2026-10-11.
- `ArchitectOverride` — component removed; only a historical comment remains (`firestore.rules:23`). Not a ship blocker. Closed 2026-10-11.
- nodejs20 → nodejs22 migration — complete in tree (`functions/package.json` engines: node 22, commit dd6478f). Removed from open queue 2026-10-11. Deployed-runtime match is a console check, not a task.
