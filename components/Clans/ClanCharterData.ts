/**
 * CLAN_CHARTER_DATA - THE STATIC CONSTITUTION PANELS
 * Part of the Atomic Design cleanup to meet 250-line CAP guidelines.
 */
export interface CharterPanel {
  id: string;
  title: string;
  sfx: string;
  content: string;
}

export const CHARTER_PANELS: CharterPanel[] = [
  {
    id: "PANEL 1",
    title: "THE EQUALITY PHYSIC (Purpose & Purity)",
    sfx: "DIVINE_CLEAVE",
    content: `I. THE STATUTE: THE RAFFLE UTILITY SHELL
A Clan is structurally defined as a "Shell"—a non-generative, passive container. Unlike a Crew, which is an active engine designed to produce and multiply value, the Clan Federation is an economic sanctuary.
* Mechanical Partition: The clan_id acts as a firewall. It allows the Acolyte to pass through the gate into mirrored raffle pools, but it is physically incapable of carrying a multiplier signal.
* The Null-Multiplier Law: Inside this shell, the Applied_Multiplier variable is hard-coded to 1.00x. This ensures that the Federation remains a "Utility" for liquidity distribution rather than a secondary factory for production bonuses.
II. THE "WHY": NEUTRALIZATION OF STATUS (PURITY)
The "Equality Physic" is the thermal barrier that prevents AdForge from devolving into a two-tier society.
* The Equal Dignity Law: Production is a forensic measurement of work; the Drum is a measurement of probability. By hard-locking the Federation from recognizing Power or Multipliers, we ensure that a Day-1 Acolyte with a single ticket has the exact same mathematical "Dignity" as a Year-5 King.
* Anti-Class Drift: In the macro-economy (Public Hall), whales can dominate. In the Federation (Clans), the pools are gated to a specific 450-soul population, and the "Luck Physic" ensures that the Seasoned Elites cannot use their production-buffs to "Out-Win" or "Wealth-Shame" new members.
* The Social Solder: This law creates a high-trust alliance environment. If an Acolyte knows the King isn't getting a "Power-Trip" bonus on his tickets, they are more likely to stay docked and contribute to the alliance's collective liquidity.
III. THE MATH: THE 75/15/10 CLEAVE
Because the Costs Incurred for the machine (Infrastructure, Sentinel Filters, API fees) are already paid for (suffrage) by the members on the Production Floor (Offerwalls/Breadloop), the Raffle math can be cleaved with 100% surgical efficiency.
1. 75% JACKPOT (The Acolyte’s Reward)
This is the primary return of liquidity. The machine takes 75% of every coin staked and holds it in the "Drum Buffer" until the draw is called. This aggressive percentage ensures that Federation Jackpots are massive and worth the "Alliance Treaty" required to enter.
2. 15% VAULT (App Retained Assets)
These coins are the platform's self-healing node. They are Retained Assets—hard-locked for the platform's stability, future-proofing, and self-insurance. They represent the collective wealth of the machine, ensuring that AdForge remains a stable financial unit for the 50-year archive.
3. 10% HOUSE (The Founder’s Purse)
* The Law: This 10% is NET PROFIT.
* The Reality: Since the Acolytes have already covered the "Costs Incurred" of the infrastructure during their grinds, this 10% cut is unencumbered.
* The Solder: It is the Founder’s reward for forging the terminal. It is the direct payout to the Architect of the Forge.`
  },
  {
    id: "PANEL 2",
    title: "THE BUREAUCRACY CAP (Commissioned vs. NCO)",
    sfx: "RANK_SOLDER_PULSE",
    content: `I. THE 180 LAW: THE COMMISSIONED COMMODITY
The 180 Law is a hard-coded census stricture. In a 450-soul alliance, the machine allocates strictly 180 slots for the Commissioned Ranks (MOD | ADMIN | KING).
* The Scarcity Physics: These roles are defined as a "Finite Commodity." Because there are only 180 spots available for 450 members (a 2/5ths ratio), these ranks carry immense diplomatic and economic weight.
* The Hardware Lock: Once the global clan_modmin_count reaches 180, the [ BESTOW ] logic for these specific roles is physically severed across all 9 Crews. The buttons transition to the [ CONTACT HIGH COUNCIL ] state, forcing senior leadership to engage in "Rank Trading" or "Demotion Audits" to free up capacity.
* The Purpose: This prevents "Bureaucracy Bloat." A Clan cannot simply promote everyone to Mod to grant them immunity. Rank must be managed as a limited resource.
II. THE SERGEANT EXEMPTION: THE IRON BACKBONE
The NCO LAW provides the logical counterbalance to the 180 Law. SERGEANTS are classified as Non-Commissioned Officers, and they are physically exempt from the alliance-wide quota.
* The "No Ceiling" Physics: There is NO LIMIT on the number of Sergeants.
* The Merit Conduit: If an Acolyte produces at an elite level and earns the "Vouch" of their Crew, they can be elevated to Sergeant regardless of how many Mods or Admins are already docked in the Clan.
* Systemic Resilience: Sergeants represent the "Iron Backbone" of the Co-Op.
III. THE REASONING: BYPASSING THE BOTTLENECK
The "Why" of the dual-tier system is to prevent the "Dead-End" Effect.
* Anti-Suppression: In a predatory alliance economy, senior Crews might "Hog" the 180 Commissioned slots to maintain control over the Signal Wall and the Enclave.
* The NCO Lifeline: An ambitious high-producer in a junior Crew is never "trapped" at Acolyte status. They can always bypass the 180-slot political bottleneck by attaining the Sergeant rank.
* Functional Parity: While they may not have the [ BESTOW ] or [ BANISH ] buttons of a Commissioned Admin, the Sergeant possesses two of the most powerful "Guts" in the terminal:
   1. MUTE-IMMUNITY: A Sergeant's signal cannot be silenced. They can speak truth to the 180 Commissioned Officers without fear of being muted.
   2. RESURRECTION POWER: The Sergeant holds the "Resurrection" node. If a member is booted by a high-weight Admin, a Sergeant can manually restore that Acolyte to the roster, acting as a check against "Bad-Faith" leadership.
IV. THE HIERARCHY SOLDER
The machine recognizes the hierarchy through Weight-Based Logic:
* KING (100): Commissioned.
* ADMIN (80): Commissioned.
* MOD (70): Commissioned.
* SERGEANT (90): NCO (The highest non-deed weight).
The Sergeant’s weight of 90 ensures they outrank Mods and Admins in the Immunity Matrix.`
  },
  {
    id: "PANEL 3",
    title: "THE SHADOW OF IDENTITY (The Power Shield)",
    sfx: "SHADOW_SOLDER",
    content: `I. THE STATUTE: THE REDACTION PROTOCOL
The "Power Shield" is an absolute stricture of the Clan interface. On the face of the Federation—including the MEMBERS roster, the SIGNAL wall, and the REGISTRY—all numeric data nodes representing Power Scores and Production Yields are physically extracted.
* The Solder: In the logic of the AllianceStrip and ClanHero, the code is forbidden from rendering the userData.power or userData.production integers.
* The Visual Result: Where a 50-person Crew strip displays a raw work score to incentivize internal competition, the 450-person Clan strip displays a clinical void.
II. THE ANCHOR: THE ETERNAL ID HASH
In the absence of numeric wealth and PII names, the machine provides the Forensic Anchor. Every Acolyte is identified strictly by their ALIAS and their ETERNAL ID HASH (e.g., #K9P2X7L).
* The Technical Node: The Hash is a high-entropy alphanumeric string derived once at the moment of account creation. It is the clinical replacement for the "Identity" that the old corporate empires used to harvest.
* The Function: It serves as the unique identifier for tracking behavior, staking history, and alliance movement. While an Alias can be updated to suit the Acolyte's whim, the Hash is Immutable.
III. THE "WHY": PREVENTING CLASS DISPARAGEMENT
The Power Shield is an active social defense mechanism. Its purpose is to neutralize Wealth Shaming and prevent the formation of an unapproachable "Elite Class."
* Recruitment Resilience: If a new Acolyte with 1,000 Power enters the room and sees a veteran with 100,000,000 Power, the psychological result is "Insignificance."
* Judge by Signal: By hiding the wealth, the machine forces the alliance to judge the man by his Signal (Words).
* Judge by Rank: Status is defined by Rank (Actions).
IV. FORENSIC NOTE: THE SOUL IN THE VOID
The Charter defines the Eternal ID Hash as the "Forensic Soul" within the digital terminal.
* Unchangeability: The Hash is unchangeable and un-editable.
* Accountability: You can change your name to hide your shame, but you cannot change your Hash. It is the ultimate anchor of accountability in the digital void.`
  },
  {
    id: "PANEL 4",
    title: "THE VANGUARD ALGEBRA (The Alpha 20%)",
    sfx: "AURIC_GLOW_ACTIVATE",
    content: `I. THE MATH: THE 24-HOUR STAKE CENSUS
The Vanguard is not a permanent class; it is a daily calculation. Every 24-hour cycle, the machine executes a forensic audit of the entire 450-soul roster, sorting every Acolyte by their STAKE_POINTS.
* The Incentive Logic: By sorting by "Stakes" instead of "Power," the machine rewards Action and Risk over Accumulation.
* The Point Physics:
   1. Alliance Stakes: Tickets (and seeds) in the private halls — Clan drums and Crew monthly drums — are weighted at a 1:1 ratio.
   2. Public Stakes: Tickets (and seeds) in the public hall are weighted at 1:0.5.
II. THE KNIGHTS (⚔️): THE SILENCE-BRINGERS (THE TOP 5%)
The Top 5% of the active population (e.g., 23 souls in a full 450-person Clan) are elevated to the rank of KNIGHT.
* The Tactical Node: Knights are the "Enforcers of the Concourse." They are granted the [ MUTE ] authority node.
* The Social Function: While a King or Admin manages the roster, the Knight manages the Signal. They are tasked with "Killing the Noise."
* The Visual Aura: Knights are identified by the ⚔️ icon and the Winner Yellow (#FFF200) "Auric Glow."
III. THE BANNERMEN (🚩): THE PRODUCTION VANGUARD (THE NEXT 15%)
The next 15% of the population (e.g., 68 souls in a full Clan) are elevated to BANNERMAN status.
* The Role: Bannermen represent the "Engine of the Heist." They are the high-volume producers whose consistent staking drives the liquidity of the Alliance War Drums.
* The Badge: They are identified by the 🚩 icon and the Radiant White (#FAFAFA) border.
IV. THE IMMUNITY SHIELD: THE VETERAN VETO
The most significant logic soldered into the Vanguard Algebra is the MUTE-IMMUNITY law.
* The Protective Logic: Both Knights and Bannermen are physically shielded from the [ MUTE ] command.
* The Balance of Power: Even the King (Weight 100) or a High Admin (Weight 80) is physically blocked from silencing a member of the Vanguard.`
  },
  {
    id: "PANEL 5",
    title: "THE SEVERANCE FAIL-SAFE (The 168-Hour Window)",
    sfx: "ALARM_PULSE_RED",
    content: `I. THE THRESHOLD: THE MINIMUM PARTNERSHIP
A Clan is not a static room; it is defined as a "Partnership of Units." To maintain the high-liquidity environment required for Mirrored Raffles, the machine requires a minimum mass of 4 CREWS.
* The Logic of Mass: With fewer than 4 Crews (approx. 200 members), the alliance lacks the "Jackpot Density" to differentiate itself from a standard 50-person Crew.
II. THE WARNING: [ INTEGRITY_WARNING ]
The moment a Crew abdicates, dissolves, or is booted—dropping the active count to strictly 3 Crews—the terminal triggers the [ INTEGRITY_WARNING ] protocol.
* Visual Reification: The Clan Hub undergoes a chromatic shift. The 1px Fire Red borders transition to a Pulsing Fire Red (#D32F2F) glow.
III. THE GRACE: THE 168-HOUR COUNTDOWN
The "Grace Period" is the final lifeline of the Federation. It is strictly limited to ONE WEEK (168 Hours) from the exact second the Integrity Warning was triggered.
* The Clock: A massive, high-contrast countdown timer is soldered into the COMMAND and SOVEREIGNTY tabs.
* The Rationale: This window is designed to force Urgent Diplomacy. It gives the Council of Kings exactly 7 days to negotiate a Treaty to restore the 4-crew minimum.
IV. THE VOID: ALLIANCE SEVERANCE
If the clock hits 00:00:00 and a 4th Crew has not successfully docked, Gembot executes the Severance Event.
* The Darkness: The Signal Wall and the Enclave Messenger are atomically terminated. All existing threads are archived in "Read-Only" mode.
* The Severance: The clan_id is stripped from all Acolyte documents. The 3 remaining Crews are forcibly returned to "LONE_UNIT" status.
* The Unit Death: The Clan Name and Sigil are released back into the available registry. The "Alliance Identity" is effectively erased from the active grid.`
  },
  {
    id: "PANEL 6",
    title: "THE PERSISTENT STAKE (The Acolyte’s Shield)",
    sfx: "ATOMIC_WALLET_LOCK",
    content: `I. THE STATUTE: UID vs. CID (THE BINDING LAW)
The "Persistent Stake" is a structural partition in the terminal’s database architecture. Within the ledger, every raffle entry is physically bound to the UID (User ID) of the Acolyte who purchased it, rather than the CID (Clan ID) of the pool where it was staked.
* The Invariant: The Clan ID functions strictly as a Access Key at the moment of purchase. Once the transaction is cleared, the Acolyte possesses a "Sovereign Ticket." The Clan merely hosts the Drum; the Acolyte owns the Stake.
II. THE "WHY": PROTECTING THE INDIVIDUAL’S LABOR
In the AdForge economy, every coin spent on a ticket represents Forensic Labor. To allow a unit leader or a system failure to erase that labor would be a violation of the Co-Op Standard.
* Anti-Hostage Physics: This law prevents "Leadership Extortion." Your rank may be stripped, and your access severed, but your Risked Capital remains protected.
III. THE SCENARIO: THE "LONE UNIT" COLD
The "Acolyte's Shield" manifests most powerfully during a Severance Event or a Boot Action.
* The Expulsion: If an Acolyte is Booted from the Clan, they lose their 450-soul network, but they keep their active stakes.
* The Persistent Pulse: Despite this social severance, the Acolyte can open their Raffle Wallet and see their T- hashes still marked as "ACTIVE."
* The Dark Win: If the Drum turns and the Acolyte's ticket is called, the 75% Jackpot is theirs, even though they no longer have a "Seat" at the alliance table. Like every raffle win it is held 24 hours, then released to their wallet.
IV. FORENSIC AUDIT: THE LEDGER’S WILL
The "Persistent Stake" ensures that the 50-Year Archive is mathematically honest. If the ticket exists, the winner exists.`
  },
  {
    id: "PANEL 7",
    title: "THE SIGNAL EMBASSY (Dual-Stream Concourse)",
    sfx: "SIGNAL_INTERLEAVE",
    content: `I. THE ARCHITECTURE: DUAL-STREAM PARTITIONING
The system physically cleaves the signal into two distinct modalities:
1. THE PUBLIC EMBASSY (THE SIGNAL)
* Target Audience: External scouts and general Hub population.
* The Content: This is the "Marketing Front." It displays strictly public recruitment ads and the Clan Charter.
2. THE PRIVATE ENCLAVE (THE WALL)
* Target Audience: The ~450 members currently docked within the Federation.
* The Interleaved Solder: For members, the machine merges the streams. They see public recruitment interleaved with private strategy signal.
II. THE PRIVACY EXCEPTION: THE "LAX" SHIELD
The Clan Wall is a Trust-Based Enclave. When a message is processed for the Clan Wall, the gembotSentinel is invoked with context: 'PRIVATE'.
* Authorized Comms-Nodes:
   * Discord Links: unlike the rest of the app, external community links are AUTHORIZED.
   * Financial Tags: Venmo, CashApp, and PayPal tags are AUTHORIZED.
* The Rationale: The machine trusts the Council of Kings to self-govern. At the Federation scale, the "Lax PII" protocol is a tool for Operational Velocity.
III. THE SOCIAL SOLDER: EMBASSY ANALOGIES
The Charter establishes a forensic parity across the entire terminal.
* The Unit Mirror: As the Crew Registry (Public) is to the Crew Wall (Private), so is the Clan Registry (Public) to the Clan Wall (Private).
* The Social Seal: Every layer of the terminal has a "Front Door" (Embassy) for the world and a "Back Room" (Enclave) for the workers.`
  },
  {
    id: "PANEL 8",
    title: "THE TRIPLE-HANDSHAKE (Alliance Sovereignty)",
    sfx: "THE_FINAL_SEAL",
    content: `I. THE TREATY: THE DOCKING PROTOCOL (THE MAJORITY LAW)
Entry into the alliance is not a right; it is a diplomatic achievement.
* The Solder: [ REQUEST TREATY ] clicks dispatch data-packets to the active Clan.
* The Legislative Count: To dock a new Crew, the Council of Kings must achieve a strictly Majority Vote (>50%).
II. THE VETO: THE STABILITY SHIELD (THE UNANIMOUS LAW)
The machine is hard-coded to prioritize the preservation of the alliance economy over the whims of its leaders.
* The Statute: Dissolving the Clan Federation requires strictly 100% UNANIMOUS CONSENT.
* The Physics of the Veto: If 8 Kings vote to dissolve but one single King votes to remain, the ballot is atomically voided. "STABILITY MAINTAINED: UNANIMOUS CONSENT REQUIRED."
III. THE DEED: ALLIANCE OWNERSHIP (THE ELITE CIRCUIT)
The "Alliance Deed" is the ultimate forensic asset.
* The Transfer Law: An Alliance Deed can ONLY be transferred between existing Crew Kings who are already docked within that specific Clan.
IV. THE TRIPLE-HANDSHAKE PHYSICS (ATOMIC TRANSFER)
1. THE PROPOSITION: The current Deed Holder selects a target King and issues a Letter of Intent (LOI).
2. THE ACCEPTANCE: The target receives a Gold-bordered card and must physically click [ ACCEPT ALLIANCE DEED ].
3. THE SEAL: original holder receives final verification. "THIS ACTION IS IRREVERSIBLE. SEAL THE DEED?"
V. THE LAW: UNILATERAL WITHDRAWAL
1. THE SOVEREIGN KEY: At any second, a Crew King (Weight 100) can click [ ABANDON ALLIANCE ]. No vote required.
2. THE IMPACT: If the exit drops the count to 3, [ INTEGRITY_WARNING ] triggers instantly.`
  },
  {
    id: "PANEL 9",
    title: "THE HIERARCHY FORGE (Authority & Ascension)",
    sfx: "SOLDER_IGNITION",
    content: `I. THE JURISDICTION LAYERS: LOCAL vs. ALLIANCE
1. CREW COMMAND (Unit Level): Focus on individual production and unit loyalty.
2. CLAN COMMAND (Alliance Level): inter-unit diplomacy and high-liquidity War Drums.
3. THE WORLD SYSTEM (Global Level): Powers earned translate into Flag Weight.
II. THE CRUCIBLE: CREWS AS THE TRAINING GROUND
The Crew is the Filter. An Acolyte who is bestowed rank in a Crew is learning the "Tactics of the Fist."
* The Philosophy: You do not lead an alliance of 450 until you have proven you can stabilize a unit of 50.
III. THE POWER MATRIX: PRIVILEGE & IMMUNITY
* KNIGHTS (⚔️): The "Active Enforcers." Possess [ MUTE ] power. MUTE-IMMUNE.
* BANNERMEN (🚩): The "Production Shield." MUTE-IMMUNE.
* SERGEANTS: The "Iron Resilience." MUTE-IMMUNE. Hold the [ RESURRECTION ] node.
* MODS/ADMINS: The "Commissioned Bureaucracy." Hold [ SUMMONS ] and [ BOOT FROM CLAN ] authority, over members below them only. Clan rank is appointed inside the clan — a crew rank alone grants no clan authority.
* KINGS: Founders of docked Crews. Weight 100. Bestow, boot, and vote on treaties and dissolution.
IV. THE GLOBAL SIGNAL: WORLD WALL JURISDICTION
* The Law of Weight: Acolyte "Flag" = 1 signal. Sergeant/Knight "Flag" = Weighted Multiplier (10x). Founder/Admin "Flag" = Instant Purge.
V. THE FOUNDING GATES: PRODUCTION REQUIREMENTS
1. THE CREW GATE: Requires strictly 20,000 Power (+5,000 per subsequent crew forged).
2. THE CLAN GATE: Requires strictly 50,000 Power (+10,000 per subsequent clan forged).
3. THE THRESHOLD LAW: Power is earned only by banking offerwall coins after the sponsor pays. It is a gate, never a price — forging spends no Power and costs no coins. Luck (raffle and Breadloop wins), money and popularity (network points) never open these gates, so a unit cannot be bought to be flipped.
4. THE "ONE" RULE: One Crew, one Clan. An Acolyte cannot dock in multiple units at once.
VI. THE SOVEREIGN CONCLUSION
Panel 9 establishes that AdForge is a Meritocratic Hierarchy. Every rank is a clinical proof of your Risk (Stakes) and your Work (Production).`
  }
];
