import React from 'react';

// Ad networks applied for but not yet live. Nothing here is clickable until a
// network approves AdForge and its SDK is wired to a verified server postback.
const PENDING_NETWORKS = [
  { id: 'SDK-S1', name: 'APPLOVIN MAX' },
  { id: 'SDK-X1', name: 'UNITY ADS' },
  { id: 'SDK-X2', name: 'CHARTBOOST' },
];

/**
 * S_CLASS_SPONSORS
 * Honest status board for SDK networks awaiting approval (no invented fill
 * rates or uptime). A-Class (AdGem) is the live wall today.
 */
const SClassExtraction: React.FC = () => (
  <section className="flex flex-col gap-8 font-mono">
    <div className="flex items-center gap-4 px-2 border-l-4 border-[#FFD600]">
      <h4 className="text-[16px] font-black uppercase tracking-[0.5em] text-[#FFD600] italic">S-CLASS SPONSORS</h4>
    </div>
    <div className="grid grid-cols-1 gap-4">
      {PENDING_NETWORKS.map((n) => (
        <div key={n.id} className="bg-[#16161E]/95 border border-[#D32F2F] p-3 rounded-[12px] shadow-2xl flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-[9px] text-white/60 uppercase font-black tracking-widest mb-1">{n.id}</span>
            <h3 className="text-xl font-black text-white uppercase tracking-wider">{n.name}</h3>
          </div>
          <span className="text-[9px] text-[#FFD600] border border-[#FFD600]/40 px-2 py-1 rounded font-black uppercase tracking-widest">PENDING APPROVAL</span>
        </div>
      ))}
    </div>
    <p className="text-[10px] text-white/75 uppercase tracking-widest px-2">Earn now on the A-Class wall. S-Class networks open here when they approve AdForge.</p>
  </section>
);

export default SClassExtraction;
