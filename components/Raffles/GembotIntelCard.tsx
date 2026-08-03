import React from 'react';

/**
 * GembotIntelCard
 * Explains the raffle economy's 75/15/10 revenue split (jackpot/vault/platform)
 * and the ticket-serial persistence rule, in plain paragraph form.
 * Sprint 14: rewritten from bulleted/tabled debug-style layout to flowing
 * copy per Founder direction, matching the B-Class CONCERNING panel standard.
 */
export const GembotIntelCard: React.FC = () => {
  return (
    <div className="mt-8 bg-[#16161E]/95 border-2 border-dashed border-[#FFD600]/40 p-4 rounded-[12px] shadow-[0_0_80px_rgba(255,214,0,0.05)]">
      <h4 className="text-base font-black text-[#FFD600] uppercase tracking-[0.3em] italic mb-4 border-b border-white/5 pb-3">
        How Raffles Pay Out
      </h4>

      <div className="space-y-4 text-[11px] leading-relaxed text-white/70">
        <p>Every drum runs on the same clean math. The stake a member puts in fuels the pot, and when the drum turns, the payout splits three ways: 75% goes straight to the jackpot for the winner, 15% is held back in reserve to keep the vault healthy for future drums, and 10% goes to the platform to keep AdForge running. No hidden fees, no surprise cuts — that split is fixed and clinical every single time.</p>
        <p>Ticket serials are bound to whoever bought them. That means a ticket stays valid and tracked no matter what happens to crews or alliances around it, right up until the drum actually turns. The only rule that matters: a member either fuels the jackpot with a real stake or steps out of the drum — there's no free-riding on someone else's ticket.</p>
        <p>The Raffle Hall itself is open to every member — nobody's locked out of a drum. Odds shown on each card are calculated in real time and can shift slightly as the clock ticks toward close, so what you see is the current best estimate, not a fixed guarantee.</p>
      </div>
    </div>
  );
};
export default GembotIntelCard;
