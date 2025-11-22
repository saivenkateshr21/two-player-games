import React, { useEffect, useRef } from 'react';

interface MoveLog {
  action: string;
  time: string;
}

interface MoveHistoryProps {
  moves: MoveLog[];
  isVisible?: boolean;
}

const MoveHistory: React.FC<MoveHistoryProps> = ({ moves, isVisible = true }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isVisible) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [moves, isVisible]);

  return (
    <div className="w-full bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl flex flex-col h-80 overflow-hidden shadow-xl">
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-3 border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center gap-2">
           <span className="text-lg">📜</span>
           <span className="font-bold text-sm tracking-wider text-slate-200 uppercase">Move History</span>
        </div>
        <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">{moves.length}</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-hide bg-slate-900/30">
        {moves.length === 0 && (
          <div className="text-slate-500 text-xs text-center mt-10 italic opacity-50">
            Moves will appear here as you play.
          </div>
        )}
        {moves.map((move, idx) => (
          <div key={idx} className="flex gap-3 text-xs animate-fade-in group hover:bg-slate-800/50 p-1 rounded transition-colors">
            <span className="text-slate-600 font-mono pt-0.5 min-w-[4.5rem] group-hover:text-slate-500 transition-colors">{move.time}</span>
            <div className="text-slate-300 border-l-2 border-indigo-500/30 pl-2 group-hover:border-indigo-500 transition-colors">
               {move.action}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
};

export default MoveHistory;