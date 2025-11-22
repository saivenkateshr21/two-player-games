
import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface CoinFlipProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const CoinFlip: React.FC<CoinFlipProps> = ({ gameMode, onGameStateChange, onGameOver, resetSignal }) => {
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
  const [flipping, setFlipping] = useState(false);
  const [result, setResult] = useState<'HEADS' | 'TAILS' | null>(null);
  const [turn, setTurn] = useState<Player>(Player.ONE);

  useEffect(() => {
      setScores({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
      setTurn(Player.ONE);
  }, [resetSignal]);

  const handlePredict = (guess: 'HEADS' | 'TAILS') => {
      setFlipping(true);
      setResult(null);
      setTimeout(() => {
          const outcome = Math.random() > 0.5 ? 'HEADS' : 'TAILS';
          setResult(outcome);
          setFlipping(false);
          const won = guess === outcome;
          const newScores = { ...scores, [turn]: scores[turn] + (won ? 1 : 0) };
          setScores(newScores);
          const action = `${turn} guessed ${guess} -> ${outcome}! ${won ? '+1' : 'Miss'}`;
          
          if (newScores[turn] >= 5) {
               onGameOver(`${turn} Wins!`);
               onGameStateChange("Game Over", `${turn} Wins!`);
          } else {
               const next = turn === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE;
               setTurn(next);
               onGameStateChange(`P1: ${newScores[Player.ONE]} | Opp: ${newScores[gameMode === GameMode.PVE ? Player.AI : Player.TWO]}`, action);
          }
      }, 1500);
  };

  useEffect(() => {
      if (gameMode === GameMode.PVE && turn === Player.AI && !flipping) {
          setTimeout(() => handlePredict(Math.random() > 0.5 ? 'HEADS' : 'TAILS'), 1000);
      }
  }, [turn, flipping]);

  return (
      <div className="flex flex-col items-center gap-8">
          <div className={`w-32 h-32 rounded-full bg-yellow-400 border-4 border-yellow-600 flex items-center justify-center text-4xl font-bold text-yellow-800 shadow-xl transition-transform duration-500 ${flipping ? 'animate-spin' : ''}`}>
              {result ? result[0] : '?'}
          </div>
          <div className="flex gap-4">
              <button disabled={flipping || (gameMode === GameMode.PVE && turn === Player.AI)} onClick={() => handlePredict('HEADS')} className="bg-slate-700 px-6 py-3 rounded-xl font-bold hover:bg-yellow-600">HEADS</button>
              <button disabled={flipping || (gameMode === GameMode.PVE && turn === Player.AI)} onClick={() => handlePredict('TAILS')} className="bg-slate-700 px-6 py-3 rounded-xl font-bold hover:bg-slate-500">TAILS</button>
          </div>
          <div className="text-xl font-bold">{scores[Player.ONE]} - {scores[gameMode === GameMode.PVE ? Player.AI : Player.TWO]}</div>
      </div>
  );
};

export default CoinFlip;
