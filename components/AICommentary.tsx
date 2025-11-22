import React, { useEffect, useRef } from 'react';

interface AICommentaryProps {
  commentaryLog: string[];
  isThinking: boolean;
  enabled: boolean;
  onToggle: () => void;
  isVisible?: boolean;
}

const AICommentary: React.FC<AICommentaryProps> = ({ commentaryLog, isThinking, enabled, onToggle, isVisible = true }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll when logs update OR when the component becomes visible (tab switch)
    if (isVisible) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [commentaryLog, isThinking, enabled, isVisible]);

  return (
    <div className="w-full bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl flex flex-col h-80 overflow-hidden shadow-xl">
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 p-3 border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${enabled ? 'bg-green-400 animate-pulse' : 'bg-red-500'}`}></div>
          <span className="font-bold text-sm tracking-wider text-indigo-100 uppercase">Gemini Commentary</span>
        </div>
        <button
          onClick={onToggle}
          className={`text-xs font-semibold px-2 py-0.5 rounded border transition-all ${
             enabled 
             ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-200 hover:bg-indigo-500/30' 
             : 'bg-slate-700 border-slate-600 text-slate-400 hover:bg-slate-600'
          }`}
        >
          {enabled ? 'ENABLED' : 'DISABLED'}
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
        {!enabled && commentaryLog.length === 0 && (
            <div className="text-slate-500 text-sm text-center mt-10 italic opacity-50">
                Commentary is disabled.
            </div>
        )}

        {enabled && commentaryLog.length === 0 && (
          <div className="text-slate-500 text-sm text-center mt-10 italic">
            Waiting for the game to start...
          </div>
        )}
        
        {commentaryLog.map((log, idx) => (
          <div key={idx} className={`flex gap-3 animate-fade-in-up ${!enabled ? 'opacity-50 grayscale' : ''}`}>
             <div className="min-w-[24px] h-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-mono text-indigo-300">
               AI
             </div>
             <div className="bg-slate-700/50 p-2 rounded-lg rounded-tl-none text-sm text-slate-200 leading-relaxed">
               {log}
             </div>
          </div>
        ))}

        {isThinking && enabled && (
          <div className="flex gap-3">
            <div className="min-w-[24px] h-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-mono text-indigo-300">
               AI
            </div>
            <div className="text-xs text-slate-500 flex items-center h-6 italic">
               Typing...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
};

export default AICommentary;