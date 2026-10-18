import React from 'react';
import { AcolyteData } from '../../types';

interface AccountGridProps {
  acolyte: AcolyteData | null;
  multiplier: number;
  aliasInput: string;
  onAliasChange: (val: string) => void;
  onAliasBlur: () => void;
  permanentHash: string;
  aliasError?: string | null;
  isEditing: boolean;
  onEditRequest: () => void;
  crewName?: string;
}

const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="bg-[#21222C]/70 backdrop-blur-md p-5 border border-[#D32F2F] shadow-[0_0_20px_rgba(0,0,0,0.4)] flex flex-col justify-between min-h-[120px] rounded-[12px] font-mono transition-all hover:border-[#FF5E00]">
    {children}
  </div>
);

const Label: React.FC<{ text: string }> = ({ text }) => (
  <span className="text-[10px] text-white/65 uppercase tracking-[0.3em] font-black">{text}</span>
);

/**
 * ACCOUNT_GRID - MOBILE-ONLY HIGH INTENSITY PROTOCOL
 * Protocol: Identity identification only. Communication restricted to public walls.
 * Updated: Reconfigured layout to a strict mobile-first 2-column grid.
 */
const AccountGrid: React.FC<AccountGridProps> = ({
  acolyte,
  multiplier,
  aliasInput,
  onAliasChange,
  onAliasBlur,
  permanentHash,
  aliasError,
  isEditing,
  onEditRequest,
  crewName
}) => {
  return (
    <div className="grid grid-cols-1 gap-4 font-mono"> {/* Mobile-only layout optimization: single-column grid */}
      {/* 1. IDENTITY & ALIAS */}
      <Card>
        <div className="flex justify-between items-start mb-2">
          <Label text="Identity / Alias" />
          <span className="text-[8px] text-[#FFD600] font-mono font-bold bg-black/60 px-2 py-0.5 border border-[#FFD600]/20 rounded">{permanentHash}</span>
        </div>
        <div className="flex flex-col gap-3">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                value={aliasInput}
                onChange={(e) => onAliasChange(e.target.value)}
                onFocus={(e) => e.target.select()}
                placeholder="ENTER ALIAS"
                autoFocus
                className="bg-black/60 border border-[#FFD600]/30 focus:border-[#FFD600] outline-none flex-1 min-w-0 font-mono text-base uppercase p-3 text-[#FAFAFA] rounded-[8px] shadow-inner"
              />
              <button
                onClick={onAliasBlur}
                className="bg-[#FFD600] hover:bg-[#FFB300] text-black font-black uppercase text-[10px] tracking-widest px-3 py-3 rounded-[8px] shrink-0"
              >
                Confirm
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="flex-1 min-w-0 truncate font-mono text-base uppercase p-3 text-[#FAFAFA]">
                {aliasInput || 'ENTER ALIAS'}
              </span>
              <button
                onClick={onEditRequest}
                className="text-white/75 hover:text-[#FFD600] font-black uppercase text-[10px] tracking-widest px-3 py-3 shrink-0"
              >
                ✎ Change
              </button>
            </div>
          )}
          {aliasError && (
            <span className="text-[10px] text-[#D32F2F] font-bold uppercase tracking-wide">{aliasError}</span>
          )}
        </div>
      </Card>

      {/* 2. RANK */}
      <Card>
        <Label text="Rank Status" />
        <div className="text-xl font-black uppercase text-white tracking-tighter truncate pb-2">
          {acolyte?.role || 'Acolyte'}
        </div>
        {/* Daily Vanguard rank from the server census (resets every UTC day) */}
        {(acolyte?.isKnight || acolyte?.isBannerman) && (
          <span className="text-[9px] font-black uppercase tracking-widest text-[#FFF200]">{acolyte?.isKnight ? '⚔️ Knight today' : '🚩 Bannerman today'}</span>
        )}
      </Card>

      {/* 3. UNITS */}
      <Card>
        <Label text="Unit Placement" />
        {/* Copy pass: internal "LONE_UNIT"/"NULL_CLAN" identifiers replaced with user-facing fallback labels */}
        <div className="text-sm font-black uppercase text-[#FF5E00] truncate pb-2">
          {acolyte?.crew_id ? (crewName || `@${acolyte.crew_id.slice(0, 8)}`) : 'No Crew'}
          <span className="mx-2 text-white/10">/</span>
          {acolyte?.clan_id ? `@${acolyte.clan_id.slice(0, 8)}` : 'No Clan'}
        </div>
      </Card>

      {/* 4. POWER */}
      <Card>
        <Label text="Total Power" />
        <div className="text-2xl font-black text-white font-mono pb-2 tracking-tighter">
          {acolyte?.power?.toLocaleString() || '0'}
        </div>
      </Card>

      {/* 5. MULTIPLIER */}
      <Card>
        <Label text="Daily Multiplier" />
        <div className="text-2xl font-black text-[#FFD600] font-mono pb-2 tracking-tighter shadow-[#FFD600]/5">
          {`${multiplier.toFixed(4)}x`}
        </div>
      </Card>
    </div>
  );
};

export default AccountGrid;