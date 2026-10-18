/**
 * BOARD_INDEX - WORLD WALL BOARD BULLETIN SELECTOR
 * Protocol: Renders the structured board index categorized by sectors.
 * Updated: Restructured the grid layout to a clean mobile-only 2-column format.
 */
import React from 'react';
import { BOARD_DATA, SECTOR_LABELS, Board } from '../../../constants/worldWallData';
import { useBrain } from '../../../logic/brainfile';

interface BoardIndexProps { onBoardClick: (board: Board) => void; }

const BoardIndex: React.FC<BoardIndexProps> = ({ onBoardClick }) => {
  const { acolyte } = useBrain();
  const isShielded = !!acolyte?.clan_id;


  const getSeverityColor = (board: Board, sectorColor: string) => {
    if (board.sector !== "the gates") return sectorColor;
    switch (board.id) {
      case '/CHATTERBOX/': case '/BANTER/': return '#4CAF50';
      case '/DEBATE/': case '/DISCOURSE/': return '#FFEB3B';
      case '/DRAMA/': case '/ROASTING/': return '#D32F2F';
      case '/CHAOSROT/': return '#0a0a0c';
      default: return sectorColor;
    }
  };

  return (
    <div className="space-y-12 pb-24 font-mono">
      {SECTOR_LABELS.map((sector) => (
        <div key={sector.name} className="flex flex-col gap-4">
          <div className="flex items-center gap-4 px-2 border-l-4" style={{ borderColor: sector.color }}>
            <h4 className="text-[12px] font-black uppercase tracking-[0.5em]" style={{ color: sector.color }}>{sector.name}</h4>
            <div className="h-px flex-1 bg-white/5" />
          </div>
          <div className="grid grid-cols-2 gap-4"> {/* Mobile-only layout optimization: strict 2-column grid without responsive breakpoints */}
            {BOARD_DATA.filter(b => b.sector === sector.name).map((board) => {
              const severityColor = getSeverityColor(board, sector.color);
              
              return (
                <button 
                  key={board.id} 
                  onClick={() => onBoardClick(board)} 
                  className="bg-[#16161E]/80 border border-white/5 border-l-4 p-6 rounded-[12px] transition-all group flex flex-col items-center justify-center min-h-[120px] text-center shadow-xl hover:scale-[1.03] active:scale-95 relative overflow-hidden"
                  style={{ borderLeftColor: severityColor }}
                >
                  <span className="text-[12px] font-black tracking-[0.3em] uppercase mb-2 text-white group-hover:text-[#FFD600]">{board.id}</span>
                  <span className="text-[8px] text-white/60 font-bold uppercase tracking-widest leading-tight">{board.tagline}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default BoardIndex;