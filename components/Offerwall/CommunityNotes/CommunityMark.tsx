import React from 'react';

export interface MarkData {
  alias: string;
  role: string;
  isTop100?: boolean;
  intel: string;
}

const CommunityMark: React.FC<{ mark: MarkData }> = ({ mark }) => {
  const getRoleColor = (role: string) => {
    switch (role.toUpperCase()) {
      case 'FOUNDER': return 'text-[#FFD600]';
      case 'SERGEANT': return 'text-[#D32F2F]';
      case 'MOD':
      case 'ADMIN': return 'text-[#FF5E00]';
      default: return 'text-white/75';
    }
  };

  return (
    <div className={`bg-black/60 p-4 rounded-[12px] border border-white/5 flex flex-col gap-3 transition-all hover:bg-black group/mark ${mark.isTop100 ? 'border-[#FFF200]/30 shadow-[0_0_20px_rgba(255,242,0,0.1)] animate-auric-glow' : ''}`}>
      <div className="flex justify-between items-center font-mono">
        <div className="flex items-center gap-3">
          <span className={`text-[10px] font-black uppercase tracking-widest ${getRoleColor(mark.role)}`}>
            [{mark.role.toUpperCase()}] {mark.alias.toUpperCase()}
          </span>
          {mark.isTop100 && (
            <span className="text-[8px] text-black bg-[#FFF200] px-2 py-0.5 font-black rounded-[2px] shadow-[0_0_10px_#FFF200] animate-pulse">
              TOP 100
            </span>
          )}
        </div>
        <span className="text-[8px] text-[#00FF00]/60 uppercase font-black">VOUCHED</span>
      </div>
      <p className="text-[11px] text-white/70 leading-relaxed italic font-mono uppercase tracking-wide">
        "{mark.intel}"
      </p>
      
      <style>{`
        @keyframes auricPulse {
          0%, 100% { box-shadow: 0 0 15px rgba(255, 242, 0, 0.1); border-color: rgba(255, 242, 0, 0.2); }
          50% { box-shadow: 0 0 30px rgba(255, 242, 0, 0.3); border-color: rgba(255, 242, 0, 0.5); }
        }
        .animate-auric-glow { animation: auricPulse 4s infinite ease-in-out; }
      `}</style>
    </div>
  );
};

export default CommunityMark;