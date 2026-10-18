import React from 'react';
import { motion } from 'motion/react';

interface RecruitPipelineProps {
  applications: any[];
  loadingApps: boolean;
  processingIds: Record<string, boolean>;
  onAccept: (aid: string) => Promise<void>;
  onDecline: (aid: string) => Promise<void>;
}

export const RecruitPipeline: React.FC<RecruitPipelineProps> = ({
  applications,
  loadingApps,
  processingIds,
  onAccept,
  onDecline
}) => {
  if (loadingApps) {
    return (
      <div className="text-center py-12 text-white/75 text-[9px] uppercase tracking-widest animate-pulse font-mono">
        Querying registry records...
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center font-mono">
        <span className="text-white/60 text-[24px] mb-3">📭</span>
        <span className="text-white/75 text-[10px] font-black uppercase tracking-widest">
          NO PENDING RECRUITS FOUND IN THIS CYCLE
        </span>
        <span className="text-white/10 text-[8px] uppercase tracking-wider mt-1">
          Gembot Sentinel Node Active
        </span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -5 }}
      transition={{ duration: 0.15 }}
      className="flex flex-col gap-4 py-2 font-mono"
    >
      {applications.map((app) => (
        <div 
          key={app.id} 
          className="p-4 bg-white/[0.02] border border-white/5 rounded-[8px] hover:border-white/10 transition-colors flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-white text-[11px] font-black uppercase tracking-wider">
                {app.alias || 'ANONYMOUS ACOLYTE'}
              </span>
              <span className="text-[8px] font-mono text-white/75 uppercase tracking-widest">
                [U-{app.uid ? app.uid.slice(0, 5).toUpperCase() : 'PENDING'}]
              </span>
              <span className="text-[8px] font-mono bg-white/5 text-[#FF6D00] border border-[#FF6D00]/10 px-1.5 py-0.5 rounded">
                PENDING REVIEW
              </span>
            </div>
            
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[9px] font-bold text-white/75 uppercase">
              <div>
                POWER: <span className="text-[#FFD600] font-black">{app.power?.toLocaleString() ?? 0} COINS</span>
              </div>
              <div>
                UNIT STATUS: <span className="text-white/60 font-black">{app.current_crew_id ? 'COMMITTED ELSEWHERE' : 'SOLITARY PRODUCER'}</span>
              </div>
            </div>

            {app.statement && (
              <div className="mt-1 p-2 bg-black/40 border border-[#FFD600]/10 rounded text-[10px] text-white/70 italic leading-relaxed font-sans font-medium">
                " {app.statement} "
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={() => onDecline(app.id)}
              disabled={processingIds[app.id]}
              className="bg-transparent border border-white/15 hover:border-[#D32F2F] hover:text-[#D32F2F] text-white/80 text-[9px] font-black px-3 py-1.5 transition-all rounded-[4px] uppercase"
            >
              DECLINE
            </button>
            <button
              onClick={() => onAccept(app.id)}
              disabled={processingIds[app.id]}
              className="bg-[#1DE9B6] hover:bg-[#1DE9B6]/80 text-black text-[9px] font-black px-3 py-1.5 transition-all rounded-[4px] uppercase disabled:bg-white/10 disabled:text-white/65"
            >
              {processingIds[app.id] ? 'ACCEPTING...' : 'ACCEPT'}
            </button>
          </div>
        </div>
      ))}
    </motion.div>
  );
};
