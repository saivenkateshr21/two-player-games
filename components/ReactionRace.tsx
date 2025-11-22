
import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface ReactionRaceProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const ReactionRace: React.FC<ReactionRaceProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [state, setState] = useState<'WAIT' | 'GO' | 'END'>('WAIT');
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });

  useEffect(() => {
      setScores({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
      startRound();
  }, [resetSignal]);

  const startRound = () => {
      setState('WAIT');
      setTimeout(() => setState('GO'), 2000 + Math.random() * 3000);
  };

  const handleTap = (player: Player) => {
      if (state === 'END') return;
      if (state === 'WAIT') {
          const opp = player === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE;
          score(opp, `${player} false start!`);
      } else {
          score(player, `${player} fastest!`);
      }
  };

  const score = (player: Player, reason: string) => {
      const newScores = { ...scores, [player]: scores[player] + 1 };
      setScores(newScores);
      if (newScores[player] >= 3) {
          setState('END');
          onGameOver(`${player} Wins!`);
          onGameStateChange('Game Over', `${player} Wins!`);
      } else {
          setState('WAIT');
          onGameStateChange(`P1: ${newScores[Player.ONE]} - Opp: ${newScores[gameMode === GameMode.PVE ? Player.AI : Player.TWO]}`, reason);
          startRound();
      }
  };

  useEffect(() => {
      if (gameMode === GameMode.PVE && state === 'GO') {
          const reflex = difficulty === Difficulty.HARD ? 200 : 500;
          const timer = setTimeout(() => handleTap(Player.AI), reflex);
          return () => clearTimeout(timer);
      }
  }, [state]);

  return (
    <div className="flex flex-col items-center gap-8 w-full">
        <div className={`w-full h-48 rounded-3xl flex items-center justify-center text-4xl font-bold transition-colors ${state === 'WAIT' ? 'bg-red-900' : 'bg-green-500'}`}>
            {state === 'WAIT' ? 'WAIT...' : 'TAP!'}
        </div>
        <div className="flex w-full gap-4 h-32">
             <button className="flex-1 bg-indigo-600 rounded-2xl text-2xl font-bold" onMouseDown={() => handleTap(Player.ONE)} onTouchStart={(e) => {e.preventDefault(); handleTap(Player.ONE)}}>P1</button>
             <button className="flex-1 bg-fuchsia-600 rounded-2xl text-2xl font-bold" onMouseDown={() => gameMode === GameMode.PVP && handleTap(Player.TWO)} onTouchStart={(e) => {e.preventDefault(); gameMode === GameMode.PVP && handleTap(Player.TWO)}} disabled={gameMode === GameMode.PVE}>{gameMode === GameMode.PVE ? 'AI' : 'P2'}</button>
        </div>
        <div className="text-2xl font-bold">{scores[Player.ONE]} - {scores[gameMode === GameMode.PVE ? Player.AI : Player.TWO]}</div>
    </div>
  );
};

export default ReactionRace;
