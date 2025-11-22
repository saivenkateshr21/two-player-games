
import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface MathDuelProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const MathDuel: React.FC<MathDuelProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
  const [currentQ, setCurrentQ] = useState<{q: string, a: number, options: number[]} | null>(null);
  const [winner, setWinner] = useState<string | null>(null);

  useEffect(() => {
    setScores({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
    setWinner(null);
    generateQuestion();
  }, [resetSignal]);

  const generateQuestion = () => {
    const ops = ['+', '-', '*'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let n1 = Math.floor(Math.random() * 15) + 1;
    let n2 = Math.floor(Math.random() * 15) + 1;
    if (difficulty === Difficulty.HARD) { n1 += 10; n2 += 10; }

    let ans = 0;
    if (op === '+') ans = n1 + n2;
    if (op === '-') ans = n1 - n2;
    if (op === '*') ans = n1 * n2;

    const opts = new Set<number>([ans]);
    while(opts.size < 4) opts.add(ans + Math.floor(Math.random() * 10) - 5);

    setCurrentQ({ q: `${n1} ${op} ${n2} = ?`, a: ans, options: Array.from(opts).sort(() => Math.random() - 0.5) });
  };

  const handleAnswer = (ans: number, player: Player) => {
    if (winner || !currentQ) return;
    
    const isCorrect = ans === currentQ.a;
    const scorer = isCorrect ? player : (player === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE);
    const newScores = { ...scores, [scorer]: scores[scorer] + 1 };
    setScores(newScores);

    const action = `${player} answered ${ans}. ${isCorrect ? 'Correct!' : 'Wrong!'}`;
    
    if (newScores[scorer] >= 5) {
        const winMsg = `${scorer === Player.AI ? 'AI' : scorer} Wins!`;
        setWinner(winMsg);
        onGameOver(winMsg);
        onGameStateChange(`Final Score`, winMsg);
    } else {
        generateQuestion();
        onGameStateChange(`P1: ${newScores[Player.ONE]} - Opp: ${newScores[scorer === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE]}`, action);
    }
  };

  useEffect(() => {
    if (gameMode === GameMode.PVE && !winner && currentQ) {
        const delay = difficulty === Difficulty.HARD ? 1500 : 3000;
        const timer = setTimeout(() => {
            const chance = difficulty === Difficulty.HARD ? 0.8 : 0.5;
            const pick = Math.random() < chance ? currentQ.a : currentQ.options.find(o => o !== currentQ.a) || 0;
            handleAnswer(pick, Player.AI);
        }, delay);
        return () => clearTimeout(timer);
    }
  }, [currentQ, winner]);

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-md">
      <div className="text-4xl font-mono bg-slate-800 p-6 rounded-xl border-2 border-slate-600 w-full text-center">{currentQ?.q}</div>
      <div className="flex w-full gap-4">
         <div className="flex-1 grid grid-cols-2 gap-2">
             <div className="col-span-2 text-center text-indigo-400 font-bold">Player 1</div>
             {currentQ?.options.map((opt, i) => (
                 <button key={i} onClick={() => handleAnswer(opt, Player.ONE)} disabled={!!winner} className="bg-indigo-700 hover:bg-indigo-600 py-3 rounded font-bold shadow">{opt}</button>
             ))}
         </div>
         <div className="w-1 bg-slate-700"></div>
         <div className="flex-1 grid grid-cols-2 gap-2 opacity-90">
             <div className="col-span-2 text-center text-fuchsia-400 font-bold">{gameMode === GameMode.PVE ? 'AI' : 'Player 2'}</div>
             {currentQ?.options.map((opt, i) => (
                 <button key={i} onClick={() => gameMode === GameMode.PVP ? handleAnswer(opt, Player.TWO) : undefined} disabled={!!winner || gameMode === GameMode.PVE} className={`py-3 rounded font-bold shadow ${gameMode === GameMode.PVE ? 'bg-slate-700' : 'bg-fuchsia-700 hover:bg-fuchsia-600'}`}>{gameMode === GameMode.PVE ? '?' : opt}</button>
             ))}
         </div>
      </div>
      <div className="text-xl font-bold">Score: <span className="text-indigo-400">{scores[Player.ONE]}</span> - <span className="text-fuchsia-400">{scores[gameMode === GameMode.PVE ? Player.AI : Player.TWO]}</span></div>
    </div>
  );
};

export default MathDuel;
