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

## App-wide security fix found from the Referrals room — DONE (deployed)

**Any signed-in member could read every other member's full profile**: wallet,
escrow, pending winnings, cashout total, hotline classification, PII strikes. The
referral roster, crew/clan rosters and the World Wall registry all queried `users/`.

- `users/{uid}` is now readable by its owner only.
- New `public_profiles/{uid}` is an allow-listed mirror (alias, ranks, crew/clan ids, power,
  stake, referral link, bounty status). It is written only by the `mirrorPublicProfile`
  trigger and is readable by signed-in, non-anonymous members.
- The 7 roster screens now read `public_profiles`. The existing profile was backfilled.
- Tests: rules users 36 (incl. 4 new privacy checks), publicProfile 4.

## Referrals room — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| Referral links / QR stickers | `adforge.win` is not a registered domain (DNS NXDOMAIN), so every shared link and printed QR was dead | Links use `https://adforgev1.web.app/join?ref=CODE` (live; the Android app verifies this host via assetlinks) |
| Late referral claims | Any established account could attach itself to a referrer later and hand out network points | `registerReferral` only within 24h of account creation (the app registers the landing code at signup) |
| Bounty bar | Showed the recruit's Power against "5,000 coins"; the bounty pays on cashouts | Bar shows `bounty_progress` (cashouts capped at 5,000, mirrored server-side) |
| Network counts | Tiers 2–4 were counted from capped client queries (10 branches / 100 rows) | Server headcounts `network_t2..t4_count`, maintained by registerReferral and the retraction trigger |
| Tier 2 points | Displayed +0 | +5 (the server table) |
| Wording | "Power points", "1.25x max coefficient", "first cashout" | Network points (multiplier only, not Power); 10,000 points = full +0.25 referral delta; bounty at 5,000 cashed out |
| Referral delta | Server didn't floor negatives (after retraction) | Floored at 0 like the client |

Tests: referral 5 (new), payout 8.

## Offerwall room — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| AdGem postback | Duplicate check was a read-then-write; two simultaneous retries could both credit escrow | The postback marker is `create()`d in the same batch, so the second one fails as a whole and returns 200 |
| Milestone handshake | Callable took 4,000–16,000 wallet coins for a "milestone" and delivered nothing; no screen used it | Retired: the endpoint now refuses; client wiring removed |
| S-Class | Invented fill rates/uptime for networks not yet live | Honest "PENDING APPROVAL" board; the Offerwall opens on A-Class (the live wall) |
| B-Class | Discovery only added listings, never re-checked them | New `gembotBClassReverify` (Wed 00:00 UTC): two failed link checks in a row → RETIRED (hidden, kept for dedup). Client shows https links only and opens them noopener |
| Production copy | Mentioned milestones; no word on escrow | Escrow until the sponsor pays; the bonus is never Power |
| Breadloop | Plays a NASA placeholder clip until AppLovin approves | No change needed: wins sit in escrow and bank only when a BREADLOOP sponsor payment is recorded (`sponsor_settlements/BREADLOOP.paid_through`), so no unbacked coins reach a wallet |

## Platform

- All functions redeployed on **Node.js 22**, ahead of the Oct 30 Node 20 cutoff.
- `gembotWorldWall` is pinned to us-east1, where it has always run, so the deploy updated it in place without deleting it.
- Leftover: the `executeMilestoneHandshake` stub stays exported until someone runs
  `firebase functions:delete executeMilestoneHandshake --region us-central1`
  (deleting live functions is outside what this session is permitted to do).
