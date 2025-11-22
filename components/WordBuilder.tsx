
import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';
import Button from './Button';

interface WordBuilderProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const WordBuilder: React.FC<WordBuilderProps> = ({ gameMode, onGameStateChange, onGameOver, resetSignal }) => {
  const [word, setWord] = useState('');
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [winner, setWinner] = useState<string | null>(null);

  useEffect(() => {
    setWord('');
    setTurn(Player.ONE);
    setWinner(null);
  }, [resetSignal]);

  const addLetter = (char: string) => {
    if (winner) return;
    const newWord = word + char;
    setWord(newWord);
    
    const action = `${turn === Player.AI ? 'AI' : turn} added '${char}'.`;
    const nextTurn = turn === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE;
    setTurn(nextTurn);
    onGameStateChange(`Word: ${newWord}`, action);
  };

  const challenge = () => {
      const challenger = turn;
      const winMsg = `${challenger === Player.AI ? 'AI' : challenger} Challenged! Round Over.`;
      setWinner(winMsg);
      onGameOver(winMsg);
      onGameStateChange(`Final Word: ${word}`, winMsg);
  };

  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
        const timer = setTimeout(() => {
            const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
            addLetter(chars[Math.floor(Math.random() * chars.length)]);
        }, 1500);
        return () => clearTimeout(timer);
    }
  }, [turn, winner]);

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-lg">
       <div className="text-4xl font-mono font-bold tracking-widest bg-slate-800 px-8 py-4 rounded-2xl border-2 border-slate-600 min-h-[4rem] text-center break-all w-full">
           {word || <span className="text-slate-600 text-sm italic">Start typing...</span>}
       </div>
       {!winner && (
           <>
             <div className="flex flex-wrap justify-center gap-1">
               {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split('').map(char => (
                   <button key={char} onClick={() => addLetter(char)} disabled={gameMode === GameMode.PVE && turn === Player.AI} className="w-8 h-10 bg-slate-700 hover:bg-indigo-600 rounded text-white font-bold">{char}</button>
               ))}
             </div>
             <Button variant="danger" onClick={challenge} disabled={gameMode === GameMode.PVE && turn === Player.AI}>🚩 Challenge</Button>
           </>
       )}
       <div className="text-xl text-indigo-200">{winner ? winner : `${turn === Player.ONE ? 'Player 1' : (gameMode === GameMode.PVE ? 'AI' : 'Player 2')}'s Turn`}</div>
    </div>
  );
};

export default WordBuilder;
