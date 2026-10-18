export interface JournalSection {
  id: string;
  title: string;
  body: string;
}

export const JOURNAL_SECTIONS: JournalSection[] = [
  {
    id: '01',
    title: 'YOUR POWER SCORE',
    body: `Power is your permanent reputation on AdForge. It never gets spent and it never expires — it just grows over time as a record of everything you have contributed to the platform. Think of it less like a currency and more like a credit history. The longer you build it, the more the platform recognizes you as someone who belongs here.

Production Power is your score. Every offerwall coin you successfully bank adds one point. The key word is bank — offerwall coins wait in escrow until the sponsor actually pays AdForge for them, and they don't count toward your power until then. Only your own offerwall work counts: raffle wins and Breadloop wins are luck, not production, and the multiplier bonus is a reward, not work — none of them add power. Being lucky shows up in your wallet, never in your power. For the purposes of crew calculations, the platform looks at a rolling 30-day window rather than your all-time total. That's by design. A member who was highly active six months ago but hasn't touched the app in weeks shouldn't carry the same weight as someone grinding every day right now. Activity that stops decays out of the crew calculation over 720 hours.

Network Points work differently. They come from the people you've brought to the platform and the people they've brought in after them. A direct recruit adds 10 network points. Their recruits add 5. The tier after that adds 3, and the tier after that adds 2. These points don't fluctuate with daily activity — they're fixed as long as those accounts remain active. The only thing that changes them is if someone leaves the platform entirely, at which point Gembot removes the contribution from your total immediately.

Network points power your referral engine only. They are kept out of your Power score on purpose: Power is what opens the gates to founding a crew (20,000 Power, plus 5,000 for each crew you've founded before) and a clan (50,000 Power, plus 10,000 each), and those gates have to be earned with your own hands — not with luck, money or popularity. Power is a threshold, never a price: founding a crew or clan costs no coins and spends no Power.`
  },
  {
    id: '02',
    title: 'THE COIN STANDARD',
    body: `Before going any further, it helps to have one number fixed in your mind. One thousand coins equals one dollar. Every figure you encounter on AdForge — jackpots, bounties, wallet balances, raffle prices — converts at that rate without exception. A 75,000 coin jackpot is seventy-five dollars. A 1,000 coin referral bounty is one dollar. The platform always displays in coins, but the real-world value behind every number is grounded in that same fixed exchange. Coins cannot be purchased, traded, or transferred between accounts. The only way to accumulate them is to earn them here.`
  },
  {
    id: '03',
    title: 'YOUR REFERRAL NETWORK',
    body: `Every member on AdForge receives a unique eight-character referral code the moment their account is created. That code is yours permanently and it generates a link you can share anywhere. When someone joins the platform through your link and enters your code during registration, they become part of your referral tree and you become part of theirs. The relationship is recorded and it doesn't change unless one of you leaves the platform.

The tree runs four tiers deep. A direct recruit — someone who used your code personally — adds 10 points to your Network Power. The people they go on to recruit add 5 points to yours. The tier after that adds 3, and the outermost tier adds 2. These points require nothing from you after the initial connection. As long as those accounts remain on the platform, the points stay attached to your network score. If an account is deleted, Gembot takes back the points it gave.

Those network points feed directly into your Referral Coefficient Delta, which is one of your three multiplier engines. The formula divides your total Network Power by 40,000. A member who has accumulated 10,000 network points — the level at which this engine reaches its ceiling — contributes a 0.25 bonus to their multiplier calculation. Building a network that size takes time and patience, but unlike the daily streak it never resets and never expires. Every person still active under your code is still working for your score whether you think about it or not.

There is also a one-time bounty woven into the system that most members don't fully appreciate until they see it land. When a direct recruit's cashouts reach 5,000 coins in total, Gembot recognizes that moment as proof that the recruit has become a genuine, productive member of the co-op. At that moment, both the recruit and their referrer each receive 1,000 coins deposited directly to their wallets. No action is required from either party. Gembot monitors every cashout and executes the payout the moment that cumulative threshold is crossed, writing a receipt to both transaction histories at the same time. It fires once, it cannot fire twice, and it cannot be triggered by a wallet balance alone — it is tied to coins actually cashed out. Each payout account (PayPal, Venmo, Cash App or Google Play) can belong to only one AdForge account.

The referral room as it appears in this section of the platform shows your direct recruits by name, with a production bar tracking each one's journey toward that cashout threshold. Your second-tier recruits appear below with partially redacted aliases — the platform protects the privacy of members further out in the tree while still giving you a sense of how deep your network runs. Tiers three and four contribute to your Network Power score in the background but are not displayed individually.

The core idea behind all of it is that every person who joins through your link makes the platform larger, and a larger platform means more members in more drums, more liquidity in more jackpots, and more collective production feeding every crew multiplier on the platform. Your network is not just a personal bonus engine. It is part of what keeps the whole economy moving forward.`
  },
  {
    id: '04',
    title: 'YOUR THREE MULTIPLIER ENGINES',
    body: `Your multiplier is built from three completely independent engines, each running its own calculation. The outputs of those engines are called deltas, and each one is a decimal bonus that gets added to the others. None of them interact with each other. A strong streak doesn't make your referral delta larger. A large crew doesn't compensate for a missing streak. They are isolated, and the settlement math treats them that way.

The Daily Streak Delta is the most accessible engine because it only asks for one thing: show up every day. The way you show up is by completing at least one Breadloop session — a five to six minute block of partner content that runs on a four-hour cooldown, up to six times a day. One session is all the streak requires. The first two days of a new streak build the connection without generating any bonus. On day three, the engine recognizes the pattern and grants a 0.05 bonus. Each subsequent day adds another 0.05 until day six, where the engine reaches its ceiling at 0.20 and holds there as long as the streak continues. Miss two consecutive days and the entire streak resets to zero, regardless of how long it had been running.

The Referral Coefficient Delta converts your Network Power into a multiplier contribution. The formula divides your total network points by 40,000. A member with 10,000 network points generates a bonus of 0.25, which is the ceiling for this engine. A large referral network is one of the more powerful things a member can build over time, but as a standalone engine it can only carry the multiplier so far. It needs the other two engines running alongside it to reach the Sky Limit.

The Crew Delta is the collective engine, and it scales higher than either of the other two. The moment a member joins any crew, the platform immediately applies a base bonus of 0.05 — the only engine with no ramp-up period. From that starting point, the delta grows in proportion to the crew's combined 30-day rolling production. The formula adds the crew's total rolling power divided by 16,000,000 to that base. A crew sustaining 16 million combined power points over 30 days pushes this delta to its ceiling of 0.2625. The stronger the crew produces together, the more every individual member earns on every banking event.`
  },
  {
    id: '05',
    title: 'HOW THE SETTLEMENT WORKS',
    body: `Your multiplier doesn't run continuously in the background — it fires at one specific moment, which is when you bank. Sponsor-funded coins (offerwall earnings and Breadloop wins) sit in escrow at a neutral 1.00x until the sponsor actually pays AdForge for them; sponsors can claw back fraudulent or reversed completions, and a clawed-back coin is removed from escrow instead of reaching your wallet. Escrow coins can't be spent or raffled. The multiplier boosts offerwall production only — Breadloop wins and raffle wins bank at 1.00x. The bonus calculation only happens at the moment of settlement, using whatever your current multiplier happens to be at that instant.

The math itself is three steps. First, the platform adds your three deltas together — your streak bonus, your referral bonus, and your crew bonus — to arrive at a single total delta. Second, it divides that total by 2.7143. Third, it adds 1.00 to the result. The number you end up with is your multiplier for that settlement. The divisor of 2.7143 is not an arbitrary number — it is the specific value that allows a member with every engine maxed out to land exactly at 1.2625x, the Sky Limit, with no room to exceed it. No member on this platform, regardless of rank, crew size, or referral network, can earn above a 26.25% bonus on their production. The ceiling exists to keep the economy balanced and prevent any group from pulling permanently out of reach of the rest of the platform.

Every banking event writes two receipts to your transaction history. The first covers your base production — the raw coin total at 1.00x. The second covers the arrears bonus — the additional coins the algorithm generated on top of that base. Both are recorded separately so the breakdown is always visible.`
  },
  {
    id: '06',
    title: 'HOW RAFFLES PAY OUT',
    body: `Every raffle drum on the platform runs on the same math without exception. When a drum closes and the winner is drawn, the total value splits three ways. Seventy-five percent goes to the winner as the jackpot. You win today, you get it tomorrow: the jackpot is held for 24 hours so every draw can be checked, then it lands in your wallet. Fifteen percent goes into the platform vault, which exists to cover operational costs, absorb unexpected expenses, and keep the platform stable over the long term. Ten percent goes to the house as the platform's net revenue from that drum.

AdForge funds its operations through sponsor and advertiser revenue — the coins members earn through the offerwall and Breadloop sessions represent real money coming into the platform from external partners. After operating costs are covered, the remaining profit splits 90% back to the membership and 10% to the platform. The marketing budget is the multiplier system and the referral bounties. Instead of spending money on outside advertising, the platform pays its own members to recruit and produce. The money that would have gone elsewhere stays inside the co-op.

One principle that applies across every drum is that raffle tickets can only be purchased with earned coins. There is no mechanism to buy in with cash directly. Beyond that, the raffle hall is the one place on AdForge where the multiplier system has no authority whatsoever. A member earning at 1.2625x and a member earning at 1.00x buy tickets at identical weight. The drum doesn't know who you are. It only knows how many tickets are in it and which one gets drawn.`
  },
  {
    id: '07',
    title: 'WHO YOU ARE RIGHT NOW',
    body: `AdForge recognizes seven distinct member profiles based on how your numbers currently sit across the three engines. These aren't permanent classifications. They are a snapshot of how the math reads your activity today, and they change the moment your activity does.

The Leech profile describes a member who has built up referral network points but isn't maintaining a daily streak and isn't contributing to a crew. The referral delta is real and it contributes something, but without the streak and crew engines running, the divisor pulls the final multiplier toward the lower end of the range. The platform is built on the assumption that the people who benefit from the network also participate in it through daily production.

The Knight is the member who showed up in the raffle hall with enough stake to land in the top 5% of that day's Vanguard. They hold mute authority on the World Wall for 24 hours and cannot be muted themselves while the rank is active. When the daily reset fires, the rank expires and the process starts fresh. Knight status is entirely a function of that single day's participation, which means it is available to anyone willing to put the coins in.

The A-Team is what the system is designed around. A member carrying a maxed streak delta, a maxed referral delta, and a crew running at elite production levels is the only profile that can reach 1.2625x. All three engines are running simultaneously and each one is contributing its maximum output. The divisor, when fed all three maxed inputs, produces exactly the Sky Limit.

The Lone Wolf carries a strong and consistent streak but no referral network and no crew. This is likely the most common profile on the platform, and for good reason — the streak engine is the most straightforward of the three and rewards nothing more than showing up every day. The streak delta alone is meaningful. At its ceiling it contributes 0.20 to the total. What the Lone Wolf gives up by operating in isolation is the other two engines, and without them the Sky Limit stays out of reach. The platform respects the individual grind while being honest that collective effort is where the ceiling lives.

The Recruitment Whale has built a significant referral network and maintains their daily streak, but operates without a crew. Two of the three engines are running, which puts this profile meaningfully above the Lone Wolf and closer to the Sky Limit than most members will ever reach on their own. The missing piece is specifically the Crew Delta, which happens to be the largest of the three engines. The Whale sits 0.0125x below the Sky Limit with no path to close that gap from where they currently stand, but they bring something the platform genuinely needs — a growing network of members for others to crew and clan with.

The Sergeant is a member who has been elevated by their crew founder based on demonstrated loyalty and production. The rank carries one specific authority that no other non-founder member holds anywhere on the platform: the ability to override a boot command issued by a moderator or admin. If a crew member gets removed in bad faith, the Sergeant can restore them. That authority doesn't expire with the daily Vanguard reset. It is a standing rank tied to the founder's trust.

The Ghost is a member whose activity has stopped for more than 48 hours. When that window closes, the streak delta resets to zero and any Vanguard rank is removed. If the member is part of a crew, their contribution to the crew's 30-day rolling power begins to decay out of the calculation over time. The effect is gradual but it compounds — a crew carrying several inactive members will see its collective Crew Delta decline as those members' 30-day windows empty out, which pulls the multiplier down for everyone still active in the unit.`
  }
];
