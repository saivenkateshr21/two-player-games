
import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface GuessNumberProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const GuessNumber: React.FC<GuessNumberProps> = ({ gameMode, onGameStateChange, onGameOver, resetSignal }) => {
  const [secret, setSecret] = useState('');
  const [guess, setGuess] = useState('');
  const [history, setHistory] = useState<{g: string, r: string}[]>([]);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [phase, setPhase] = useState<'SET' | 'GUESS'>('SET');
  const [winner, setWinner] = useState<string | null>(null);

  useEffect(() => {
      setSecret(''); setGuess(''); setHistory([]); setPhase('SET'); setWinner(null);
      if (gameMode === GameMode.PVE) {
          setSecret(Math.floor(Math.random() * 100).toString().padStart(2, '0'));
          setPhase('GUESS');
          setTurn(Player.ONE);
      }
  }, [resetSignal]);

  const handleSubmit = () => {
      if (guess.length !== 2) return;
      if (phase === 'SET') {
          setSecret(guess); setGuess(''); setPhase('GUESS'); setTurn(Player.TWO);
          onGameStateChange('Secret Set', 'Secret locked. Guessing starts.');
      } else {
          const g = parseInt(guess);
          const s = parseInt(secret);
          let res = g === s ? 'CORRECT' : g < s ? 'Low' : 'High';
          setHistory([...history, { g: guess, r: res }]);
          setGuess('');
          if (g === s) {
              const winMsg = `${turn === Player.AI ? 'AI' : turn} Wins!`;
              setWinner(winMsg);
              onGameOver(winMsg);
              onGameStateChange(`Correct: ${s}`, winMsg);
          } else {
             onGameStateChange(`Last: ${g} (${res})`, `${turn} guessed ${g}: ${res}`);
          }
      }
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-md">
        <div className="text-5xl font-mono bg-slate-800 px-8 py-4 rounded-xl tracking-[1em]">{guess.padEnd(2, '_')}</div>
        {!winner && (
            <div className="grid grid-cols-3 gap-2">
                {[1,2,3,4,5,6,7,8,9,0].map(n => (
                    <button key={n} onClick={() => guess.length < 2 && setGuess(g => g + n)} className="bg-slate-700 p-4 rounded font-bold text-xl">{n}</button>
                ))}
                <button onClick={() => setGuess('')} className="bg-red-900 p-4 rounded text-sm">CLR</button>
                <button onClick={handleSubmit} className="bg-green-600 p-4 rounded font-bold text-sm">{phase === 'SET' ? 'LOCK' : 'GUESS'}</button>
            </div>
        )}
        <div className="w-full bg-slate-800/50 rounded p-4 h-32 overflow-y-auto text-sm">
            {history.map((h, i) => <div key={i} className="flex justify-between border-b border-slate-700"><span>{h.g}</span><span className={h.r==='Low'?'text-blue-400':'text-red-400'}>{h.r}</span></div>)}
        </div>
        {winner && <div className="text-emerald-400 font-bold text-xl">{winner}</div>}
    </div>
  );
};

export default GuessNumber;
