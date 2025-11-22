import React, { useState, useEffect } from 'react';
import { Player, RPSMove, GameMode, Difficulty } from '../types';
import Button from './Button';

interface RPSProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const RockPaperScissors: React.FC<RPSProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [p1Move, setP1Move] = useState<RPSMove>(RPSMove.NONE);
  const [p2Move, setP2Move] = useState<RPSMove>(RPSMove.NONE);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [result, setResult] = useState<string>('');
  
  useEffect(() => {
    setP1Move(RPSMove.NONE);
    setP2Move(RPSMove.NONE);
    setTurn(Player.ONE);
    setResult('');
  }, [resetSignal]);

  const moves = [RPSMove.ROCK, RPSMove.PAPER, RPSMove.SCISSORS];
  const emojis: Record<RPSMove, string> = {
    [RPSMove.ROCK]: '🪨',
    [RPSMove.PAPER]: '📄',
    [RPSMove.SCISSORS]: '✂️',
    [RPSMove.NONE]: '?'
  };

  const determineWinner = (m1: RPSMove, m2: RPSMove) => {
    const p2Name = gameMode === GameMode.PVE ? 'AI' : 'Player 2';
    if (m1 === m2) return 'Draw!';
    if (
      (m1 === RPSMove.ROCK && m2 === RPSMove.SCISSORS) ||
      (m1 === RPSMove.PAPER && m2 === RPSMove.ROCK) ||
      (m1 === RPSMove.SCISSORS && m2 === RPSMove.PAPER)
    ) {
      return 'Player 1 Wins!';
    }
    return `${p2Name} Wins!`;
  };

  const handleMove = (move: RPSMove) => {
    if (result) return;

    if (gameMode === GameMode.PVE) {
      // Instant Resolution for PvE
      setP1Move(move);
      
      const aiMove = moves[Math.floor(Math.random() * moves.length)];
      setP2Move(aiMove);
      
      const winMsg = determineWinner(move, aiMove);
      setResult(winMsg);
      
      onGameStateChange(
        `P1 chose ${move}, AI chose ${aiMove}`, 
        `Player 1 picked ${move}, AI picked ${aiMove}. Result: ${winMsg}`
      );
      onGameOver(winMsg);

    } else {
      // PvP Logic with hidden turns
      if (turn === Player.ONE) {
        setP1Move(move);
        setTurn(Player.TWO);
        onGameStateChange("P1 has chosen. Waiting for P2.", "Player 1 locked in a move.");
      } else {
        setP2Move(move);
        const winMsg = determineWinner(p1Move, move);
        setResult(winMsg);
        onGameStateChange(
          `Reveal: P1(${move}) vs P2(${p1Move})`, 
          `Player 2 chose ${move}. Result: ${winMsg}`
        );
        onGameOver(winMsg);
      }
    }
  };

  if (result) {
     return (
       <div className="flex flex-col items-center gap-8 animate-fade-in">
         <div className="flex gap-12 text-center">
            <div className="flex flex-col items-center">
              <span className="text-sm text-slate-400 uppercase tracking-wider">Player 1</span>
              <div className="text-6xl mt-2 animate-bounce">{emojis[p1Move]}</div>
            </div>
             <div className="flex flex-col items-center justify-center">
               <span className="text-4xl font-bold text-slate-500">VS</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-sm text-slate-400 uppercase tracking-wider">
                {gameMode === GameMode.PVE ? 'AI' : 'Player 2'}
              </span>
              <div className="text-6xl mt-2 animate-bounce">{emojis[p2Move]}</div>
            </div>
         </div>
         <div className="text-2xl font-bold text-emerald-400 mt-4">{result}</div>
       </div>
     )
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-xl font-medium text-slate-300 mb-4">
        {gameMode === GameMode.PVE 
          ? "Choose your weapon against AI!" 
          : (turn === Player.ONE ? "Player 1, Choose your weapon!" : "Player 2, Choose your weapon!")}
      </div>
      
      {/* Obfuscation curtain for local PvP */}
      {gameMode === GameMode.PVP && turn === Player.TWO && p1Move !== RPSMove.NONE && (
          <div className="text-xs text-slate-500 mb-2">(Player 1's move is hidden)</div>
      )}

      <div className="flex gap-4">
        {moves.map(m => (
          <button
            key={m}
            onClick={() => handleMove(m)}
            className="w-24 h-24 bg-slate-700 hover:bg-indigo-600 rounded-full flex items-center justify-center text-4xl shadow-lg transition-all hover:scale-110 active:scale-95"
          >
            {emojis[m]}
          </button>
        ))}
      </div>
    </div>
  );
};

export default RockPaperScissors;