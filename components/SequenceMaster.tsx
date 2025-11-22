
import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface SequenceMasterProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const COLORS = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500'];

const SequenceMaster: React.FC<SequenceMasterProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputSeq, setInputSeq] = useState<number[]>([]);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [phase, setPhase] = useState<'WATCH' | 'PLAY'>('WATCH');
  const [winner, setWinner] = useState<string | null>(null);
  const [flash, setFlash] = useState<number | null>(null);

  useEffect(() => {
      startNewGame();
  }, [resetSignal]);

  const startNewGame = () => {
      const start = [Math.floor(Math.random() * 4)];
      setSequence(start);
      setInputSeq([]);
      setTurn(Player.ONE);
      setWinner(null);
      setPhase('WATCH');
      playSequence(start);
  };

  const playSequence = (seq: number[]) => {
      setPhase('WATCH');
      let i = 0;
      const interval = setInterval(() => {
          if (i >= seq.length) {
              clearInterval(interval);
              setFlash(null);
              setPhase('PLAY');
              return;
          }
          setFlash(seq[i]);
          setTimeout(() => setFlash(null), 400);
          i++;
      }, 800);
  };

  const handlePress = (idx: number) => {
      if (phase === 'WATCH' || winner) return;
      if (gameMode === GameMode.PVE && turn === Player.AI) return;
      processInput(idx);
  };

  const processInput = (idx: number) => {
      const currentStep = inputSeq.length;
      if (idx !== sequence[currentStep]) {
          const winMsg = `${turn === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE} Wins!`;
          setWinner(winMsg);
          onGameOver(winMsg);
          onGameStateChange("Game Over", `${turn} failed! ${winMsg}`);
          return;
      }

      const newInput = [...inputSeq, idx];
      setInputSeq(newInput);
      setFlash(idx);
      setTimeout(() => setFlash(null), 200);

      if (newInput.length === sequence.length) {
          const nextColor = Math.floor(Math.random() * 4);
          const newSeq = [...sequence, nextColor];
          setSequence(newSeq);
          setInputSeq([]);
          const nextTurn = turn === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE;
          setTurn(nextTurn);
          onGameStateChange(`Level ${newSeq.length}`, `${turn} succeeded! ${nextTurn}'s turn.`);
          setTimeout(() => playSequence(newSeq), 1000);
      }
  };

  useEffect(() => {
      if (gameMode === GameMode.PVE && turn === Player.AI && phase === 'PLAY' && !winner) {
          let step = 0;
          const interval = setInterval(() => {
              if (step >= sequence.length) {
                  const nextColor = Math.floor(Math.random() * 4);
                  const newSeq = [...sequence, nextColor];
                  setSequence(newSeq);
                  setInputSeq([]);
                  setTurn(Player.ONE);
                  onGameStateChange(`Level ${newSeq.length}`, `AI succeeded! Player 1's turn.`);
                  clearInterval(interval);
                  setTimeout(() => playSequence(newSeq), 1000);
                  return;
              }
              setFlash(sequence[step]);
              setTimeout(() => setFlash(null), 200);
              step++;
          }, 600);
          return () => clearInterval(interval);
      }
  }, [turn, phase]);

  return (
      <div className="flex flex-col items-center gap-8">
          <div className="grid grid-cols-2 gap-4">
              {COLORS.map((c, i) => (
                  <button key={i} className={`w-24 h-24 rounded-2xl transition-all ${c} ${flash === i ? 'brightness-150 scale-110 shadow-[0_0_30px_white]' : 'opacity-80'}`} onMouseDown={() => handlePress(i)} />
              ))}
          </div>
          <div className="text-xl font-bold">{winner || (phase === 'WATCH' ? 'Watch Sequence...' : `${turn}'s Turn`)}</div>
      </div>
  );
};

export default SequenceMaster;
