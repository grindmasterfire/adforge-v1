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
- `executeMilestoneHandshake` deleted from production (with the owner's approval) and removed from the code.

## Raffles room — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| Ticket privacy | Every ticket (public, clan and crew drums) was readable by any signed-in user, along with its buyer's uid, so anyone could see who bought what | Tickets are readable by their buyer only (all four ticket paths). Results stay public by hash |
| Client-minted hashes | Unused `Math.random` drum/ticket hash helpers lived in the raffle constants | Removed; hashes are minted server-side only |
| Empty marketplace | The "NO ACTIVE RAFFLES" text was at 10% opacity (invisible) | Readable |
| Caps / limits | Checked: the 100-ticket CAPPED limit is enforced inside the purchase transaction; price/stake limits 1–1,000 (royalty 10,000) | — |

Tests: rules crewRaffles 19.

## World Wall room — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| MUTE_ROOM / BOOT_ROOM | Only the app hid the input; a muted or booted member could still post straight to Firestore | Rules reject posts while `room_mute_expiry` / `room_boot_expiry` is in the future |
| Multiplier on posts | The client supplied `mult` with no check (could claim "9.99x"); clan members showed a fake "1.00x" | Rules accept 1.00x–1.26x or MASKED; clan members post MASKED |
| Crew standings | The MULT column read a field nobody writes (always 1.0000x) | Shows the real crew delta from 30-day rolling power |
| Registry | Missing join dates showed an invented date | Shows "--" |
| Sentinel `g` flag | Checked: gembot.ts and littleGem.ts reset `lastIndex` before every test | — |

Tests: rules social 27 (4 new).

## Crews room — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| bestowRank | Accepted any rank string (an Admin could crown a "Founder"); could demote the Founder or a peer; every bestow wiped `isBannerman`; not transactional | Allow-list Sergeant/Admin/Mod/Acolyte; only ranks below yours, only on members below you; 40% cap (Bug #50) counted inside a transaction; Vanguard flags untouched |
| Hand-made royalty | BESTOW_KNIGHT/BESTOW_BANNERMAN set a permanent Knight/Bannerman *role*, which never expired and unlocked 10,000-coin royalty drums without staking. Worse, "demote to Acolyte" fell through to BESTOW_KNIGHT | Actions removed; Knight/Bannerman come only from the nightly stake census; demote goes through bestowRank |
| Knight mute carve-out | Checked `role === 'Knight'`, but Knight is now a flag, so it never applied | Honors `isKnight`; Knights can mute Acolytes only |
| Officer reach | An Admin could boot or mute another Admin | Officers act only on members below them |
| Boot | Booted members kept `clan_id` / `clan_role` | Boot leaves the clan too |
| RESTORE (Sergeant) | Could never work: boot cleared `crew_id`, then RESTORE refused "not in crew" | Boot records `booted_from_crew`; RESTORE returns them to the crew and its clan |
| Crew size | No cap on accepting members | 50 (9 × 50 = the 450 clan ceiling), in a transaction (two crews can't take the same applicant) |
| Crew power | Joining added the recruit's *lifetime* Power to the crew's rolling power (leaving subtracted it), so crew-hopping pumped Crew Delta. The journal defines Crew Delta as "combined 30-day rolling production" | Only Power banked while docked feeds the crew (settleArrears). New crews start at 0; join/leave/boot move no Power |
| power_log | Append-only, so it would outgrow Firestore's 1 MiB doc limit | Pruned to the 30-day window on each banking. An empty log now means 0 (it used to fall back to lifetime total_power) |
| Back doors | Grep for DEV_FOUNDER_RECLAIMED / loginAsArchitect / MOCK_MEMBER / TEST_CLAN_ALPHA / ArchitectOverride / isArchitect / signInMock: none in app, functions or rules | — |

Tests: crewGovernance 16 (new), banking 11, crewDissolution 8.

## Clans room — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| Winner privacy (all drums + Breadloop) | Closed drum/window docs stored `winner_uid`, readable by any member, which named every winner and broke the hash-only canon | Winner is recorded in server-only `draw_winners/{collection}_{id}`. Drum docs keep hashes only. Breadloop's "did I win" reads the member's own escrow entry; the variance audit reads draw_winners (legacy docs still count) |
| Clan size | No crew cap on admission | 9 crews (9 × 50 = 450) |
| Alliance inventory | Never wired; always "No active stakes" (at 10% opacity) | Live list of the member's own clan-drum tickets with WIN/LOSS after the draw |
| Fake serials | The seeder modal and roster footer showed `Math.random` "serials" | Removed; serials are issued server-side |
| Embassy | Checked: live snapshots, no mock data | — |
| Earlier today (already deployed) | Unanimous dissolution, withdrawal + 168h integrity clock, deed triple-handshake, clan seats (bestow/boot/mute), Sergeant resurrection, clan mutes enforced, royalty drums | clanCharter 13, clanGovernance 13 |

Tests: raffleClose 5 (winner privacy), breadloopClose 3, all 5 rules suites.

## World Wall, second pass — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| Draw announcements | Gembot wrote every win, Breadloop close and unclaimed notice as a top-level `world_wall/{randomId}` doc. No screen reads those, so no win was ever announced | They post to `/CULT/` (Raffle Strategy) as real thread posts (hashes only, no names) |
| Gembot self-moderation | The moderator would have scanned Gembot's own posts, and its Bitcoin pattern can match inside a 64-char drum hash | Skips uid GEMBOT (a post's uid can't be forged; rules pin it to auth) |
| Rosters / registry | Re-checked after the public_profiles move: registry, crew/clan standings and member lists read the mirror | — |

Tests: raffleClose 6.

## App-wide wrap-up — DONE (deployed)

| Area | Found | Fixed |
|------|-------|-------|
| Node runtime | Node 20 is cut off Oct 30 | Every function redeployed on Node.js 22 (`engines.node: 22`) |
| Account deletion (Play requirement) | No way to delete an account | `deleteAccount` callable (type DELETE; Founders hand off first; frees the crew seat and alias; removes the profile, subcollections and sign-in; keeps queued payouts and the payout-handle fingerprint). Profile → **Delete my account**. Web page: https://adforgev1.web.app/delete-account.html |
| Privacy policy (Play requirement) | None existed | https://adforgev1.web.app/privacy.html, linked from the login screen |
| HTML caching | The CDN cached static pages for an hour | `*.html` served no-cache |
| Breakpoints | One leftover `sm:px-0` (PersonalWall) | Removed; no `sm:/md:/lg:/xl:` classes remain |
| 250-line cap | Every source file is ≤ 250 lines **except `firestore.rules` (≈700)** | Can't be split: Firebase accepts exactly one rules file and rules have no import. It is sectioned and commented per collection |
| Splash / Login | Google popup sign-in, no anonymous path, no back doors | Privacy link added |

## Play Console — ready to paste

**Privacy policy URL:** `https://adforgev1.web.app/privacy.html`
**Account deletion URL:** `https://adforgev1.web.app/delete-account.html`

**Data safety form**
- Does the app collect or share user data? **Yes**
- Encrypted in transit? **Yes**
- Can users request deletion? **Yes** (in-app and at the URL above)
- Data collected (all *required*, purposes **App functionality, Account management, Fraud prevention/security**; none for advertising):
  - Personal info → **Name, Email address, User IDs**
  - Financial info → **Other financial info** (payout handle, cash-out history)
  - Messages → **Other in-app messages** (board posts, crew/clan chat, support hotline)
  - App activity → **App interactions, Other user-generated content**
- Data shared with third parties: **No**. Firebase/Google Cloud, Gemini and the payout services act as service providers. AdGem runs its own wall in a frame and receives only the AdForge account ID needed to credit you.
- Location, contacts, photos, device IDs, health: **not collected**

**Store listing**
- Short description (≤80): `Earn coins from sponsor offers, join crews, enter raffles, cash out real money.`
- Full description:
  > AdForge is a co-op earning platform. Complete sponsor offers on the offerwall to earn coins. Coins wait in escrow until the sponsor pays, then bank to your wallet with your daily multiplier bonus. Build a streak, recruit through your referral link, and dock in a crew to raise your multiplier up to 1.26x. Enter coin raffles where every drum pays 75% to the winner, and cash out from 5,000 coins ($5) to PayPal, Venmo, Cash App or a Google Play gift card. Results are published by ticket hash, never by name, and every balance is handled on our servers, never on your phone.
- Category: **Lifestyle** (or Entertainment). Target audience: **18+**.

**Filing note (yours to submit):** raffles take coin entries, and coins convert to cash. Answer the content-rating questionnaire's gambling questions **Yes, simulated/real-money prizes**. Expect Google's *Real-Money Gambling, Games and Contests* declaration form. The sweepstakes framing is the free entry route: Breadloop liveness seats are free and earn AMOE receipts.

## Remaining items (only you can do these)
1. Record sponsor payments as they arrive: set `sponsor_settlements/ADGEM.paid_through` (and `BREADLOOP` once AppLovin pays). That is what releases escrow to wallets.
2. AppLovin / Unity / Chartboost approvals. S-Class shows "pending approval" until then; Breadloop pots stay in escrow until a BREADLOOP payment is recorded.
3. Play Console forms above, and set the real Breadloop CPM in `config/platform.pot_per_seat` once known (default 100 coins/seat).

## Final verification (2026-10-18)
- Functions emulator suites, each in its own session: banking 11, breadloopClose 3, clanCharter 13, clanGovernance 13, crewDissolution 8, crewGovernance 16, deleteAccount 8, payout 8, profile 8, publicProfile 4, raffleClose 6, referral 5, streak 4, vanguard 11. **All 120 pass.**
- Rules suites: users 36, social 27, clans 15, crews 19, crewRaffles 19. **All 116 pass.**
- vitest 64 pass. Client and functions typecheck clean.
- Deployed: all functions (Node 22), Firestore rules, hosting.
- Run everything: `scratchpad runall.sh` pattern. Run each `tests/functions/*.test.mjs` with `emulators:exec --only auth,firestore,functions` in its own session (fixtures share ids).

## Second pass — button-by-button audit (2026-10-18 night) — DEPLOYED

Fixed:
- **Breadloop**:
  - The liveness timer, winner auto-advance and result watcher no longer reset on every re-render (they could stall).
  - A failed liveness save is now reported as a failure instead of showing "passed".
  - "Seat confirmed" is no longer hidden by the cooldown panel.
- **Raffles**:
  - Ticket quantity capped at 100 (the server limit).
  - Server-side 10s seed debounce plus a client in-flight guard (a double tap made two drums).
  - Price 0 is blocked.
  - Odds and remaining tickets use the real ticket count.
  - The Members count is real.
  - Active tickets show their serial.
  - Filter chips cover every drum type.
  - The ticker shows each drum once.
  - Copying a hash confirms it.
  - Empty history clears.
- **World Wall**:
  - Sergeants can hide posts.
  - My Activity queries are allowed by the rules.
  - The draft is restored when a post is rejected.
  - "PIT"/"DOX" match whole words only.
  - FOLLOW THREAD and BUMP CALL removed (they did nothing).
- **Crews**:
  - The deed transfer works end to end. Officers (Sergeant/Admin/Mod) can receive it, and the recipient gets an ACCEPT banner.
  - Sovereignty reads the live crew doc.
  - A LEAVE CREW button exists.
- **Clans**:
  - The Raffles tab shows the clan's drums.
  - Roster governance buttons send the clan id.
  - Crew decks filter by crew id.
  - Hall cards show real ticket and member counts.

Third pass (same night), all deployed. Every item on the "known, not yet fixed" list is now fixed:
- **Buttons match the server.** `logic/crewPermissions.ts` and `logic/clanPermissions.ts` copy the server's rank law, so the crew member list, the crew post drawer and the clan roster only show actions the server will accept.
- **Refusals are explained.** Any refusal (rank, cap, immunity, cooldown) is shown to the member instead of failing silently.
- **Dead buttons wired.** Enclave Banish boots from the crew. Clan Mute calls the clan mute. Clan Resurrect calls clanRestoreMember. Strategy Board threads keep and show their opening message. My Activity shows your application status instead of a dead Accept.
- **Rules.** Crew mutes are now enforced on the crew board. Sergeants can enter the crew Enclave.
- **Crew bans** are crew-only (`banned_from_crews`) and can't be undone by RESTORE. Banned applicants are refused.
- **Forge saves everything.** Crew and clan forge save motto, charter, emblem or sigil, and colours. New clans list in the registry immediately.
- **Embassy** shows the visited crew's posts and members.
- **Banking** re-runs on every return to the hub (throttled to 2 minutes), so wins released mid-session bank right away.
- **Login.** The backdrop image loads, and sign-in errors are explained.
- **Referrals.** A captured `?ref=` can't attach to a different account.
