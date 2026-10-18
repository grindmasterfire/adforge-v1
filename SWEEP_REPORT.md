# AdForge Production Sweep — 2026-10-18

Room-by-room sweep: Profile/Wallet → Referrals → Offerwall → Raffles → World Wall →
Crews → Clans → World Wall again → app-wide wrap-up. Every money or rank change is
server-side; each room is tested in the emulator, deployed to adforgev1, committed
and pushed to `ccr-0d0a409f-0931nx`.

## Decisions made during the sweep (and why)

| # | Question | Decision | Reason |
|---|----------|----------|--------|
| 1 | Hotline daily cap | No member-facing cap. A 250/day bot-scale ceiling, a 3s gap and a 1,000-char limit stay. | Sprint 22 says the hotline never has a daily cap. Each message still costs two paid Gemini calls, so a script can't drain the account. |
| 2 | Breadloop split | 90% winner / 10% platform, no vault | The Breadloop V2 notes. The sealed room is not a drum, so it has nothing to roll over. |
| 3 | Vanguard eligibility | Founders, Sergeants, Admins and Mods (crew or clan rank) never take a Knight/Bannerman slot. They still count toward roster size. | The old census rule: Knight/Bannerman is the rank-and-file's ladder, and leaders already hold a seat. |
| 4 | Crew Enclave access | Stays Mod+ | It is the officers' room. The members' room is the crew board. |
| 5 | Multiplier formula | Unchanged | It matches the journal and charters exactly. |

## Profile / Wallet room — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| Alias | No shape check; two people could claim the same alias at once | 3–20 chars, `[A-Za-z0-9_-]`, not all digits, reserved names blocked, transactional claim in `aliases/`, 30-day cooldown |
| Multiplier display | The client used a different crew delta than the server | `logic/physics.ts` mirrors `summitMultiplier.ts` (crew delta only when docked) |
| Ledger | Escrow and pending raffle wins weren't shown | LedgerNode shows escrow and the 24h raffle hold |
| Payout | No destination; amounts floored to whole dollars | Destination required; one AdForge account per payout handle; exact cents |
| Receipts | Unknown types showed raw codes | ForensicReceipts / print labels cover every server type |
| Little Gem hotline | Messages vanished when you left the Wallet and came back. They also flashed and disappeared on devices whose clock ran ahead, because of a per-visit device-clock cutoff. Errors were generic, and typed text was lost on failure. | Shows the whole of today's session; shows the server's reason; gives the typed text back |
| System inbox | Sorted by time-of-day text, so days mixed together; long messages were truncated; the grid was too wide for 375px | Sorts by real time; shows the date for older items; text wraps; columns narrowed |
| Winner receipts | Breadloop wins showed +0 (missing `amount_won`) | Breadloop inbox doc carries name/serial/amount_won |
| Breadloop result | Showed 75/15/10 and a random "serial" | 90/10, and the serial comes from the server drum hash |
| Breadloop close | A re-run could credit escrow twice | Transaction re-checks OPEN (test: two concurrent runs pay once) |
| Sign-out | OK | — |

Tests: vanguard 11, breadloopClose 3, banking 11, profile 8, vitest 64.
