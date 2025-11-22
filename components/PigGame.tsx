import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';
import Button from './Button';

interface PigGameProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const WINNING_SCORE = 100;

const PigGame: React.FC<PigGameProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
  const [currentTurnScore, setCurrentTurnScore] = useState<number>(0);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [winner, setWinner] = useState<string | null>(null);
  const [diceValue, setDiceValue] = useState<number>(1);
  const [isRolling, setIsRolling] = useState<boolean>(false);

  useEffect(() => {
    setScores({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
    setCurrentTurnScore(0);
    setTurn(Player.ONE);
    setWinner(null);
    setDiceValue(1);
  }, [resetSignal]);

  const getOpponent = () => gameMode === GameMode.PVE ? Player.AI : Player.TWO;

  const rollDice = () => {
    if (winner || isRolling) return;
    
    setIsRolling(true);
    
    // Animation effect
    let rollCount = 0;
    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
      rollCount++;
      if (rollCount > 8) {
        clearInterval(interval);
        finalizeRoll();
      }
    }, 50);
  };

  const finalizeRoll = () => {
    const roll = Math.floor(Math.random() * 6) + 1;
    setDiceValue(roll);
    setIsRolling(false);

    const playerName = turn === Player.AI ? 'AI' : turn;

    if (roll === 1) {
      // Bust!
      setCurrentTurnScore(0);
      const nextTurn = turn === Player.ONE ? getOpponent() : Player.ONE;
      setTurn(nextTurn);
      onGameStateChange(
        getReadableState(),
        `${playerName} rolled a 1! Turn lost. Switching to ${nextTurn === Player.AI ? 'AI' : nextTurn}.`
      );
    } else {
      const newTurnScore = currentTurnScore + roll;
      setCurrentTurnScore(newTurnScore);
      onGameStateChange(
        getReadableState(newTurnScore),
        `${playerName} rolled a ${roll}. Turn total: ${newTurnScore}.`
      );
      // NOTE: AI will check immediately after state update via effect if it wants to hold
    }
  };

  const holdScore = () => {
    if (winner || isRolling) return;

    const newTotal = scores[turn] + currentTurnScore;
    const newScores = { ...scores, [turn]: newTotal };
    setScores(newScores);
    setCurrentTurnScore(0);

    const playerName = turn === Player.AI ? 'AI' : turn;
    let actionDesc = `${playerName} held with ${currentTurnScore} points. Total: ${newTotal}.`;

    if (newTotal >= WINNING_SCORE) {
      let winMsg = '';
      if (turn === Player.ONE) winMsg = 'Player 1 Wins!';
      else if (turn === Player.AI) winMsg = 'AI Wins!';
      else winMsg = 'Player 2 Wins!';
      
      setWinner(winMsg);
      onGameOver(winMsg);
      onGameStateChange(`Final: ${newTotal} - ${scores[turn === Player.ONE ? getOpponent() : Player.ONE]}`, `${actionDesc} ${winMsg}`);
    } else {
      const nextTurn = turn === Player.ONE ? getOpponent() : Player.ONE;
      setTurn(nextTurn);
      onGameStateChange(getReadableState(0, newScores), actionDesc);
    }
  };

  const getReadableState = (tempScore = currentTurnScore, currentScores = scores) => {
    return `P1: ${currentScores[Player.ONE]} | Opp: ${currentScores[getOpponent()]} | Current Turn (${turn}): ${tempScore}`;
  };

  // --- AI Logic ---
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner && !isRolling) {
      const timer = setTimeout(() => {
        decideAIMove();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [turn, winner, isRolling, currentTurnScore]);

  const decideAIMove = () => {
    const aiTotal = scores[Player.AI];
    const oppTotal = scores[Player.ONE];
    
    // Win immediately if possible
    if (aiTotal + currentTurnScore >= WINNING_SCORE) {
      holdScore();
      return;
    }

    // Risk thresholds
    let threshold = 20;
    if (difficulty === Difficulty.EASY) threshold = 15;
    if (difficulty === Difficulty.HARD) {
        // More aggressive if losing, safer if winning
        if (oppTotal > aiTotal) threshold = 25;
        else threshold = 18;
    }

    if (currentTurnScore >= threshold) {
        holdScore();
    } else {
        rollDice();
    }
  };

  const DiceFace = ({ val }: { val: number }) => {
      const dots = [];
      if ([1, 3, 5].includes(val)) dots.push('top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'); // Center
      if ([2, 3, 4, 5, 6].includes(val)) dots.push('top-3 left-3'); // Top Left
      if ([2, 3, 4, 5, 6].includes(val)) dots.push('bottom-3 right-3'); // Bottom Right
      if ([4, 5, 6].includes(val)) dots.push('top-3 right-3'); // Top Right
      if ([4, 5, 6].includes(val)) dots.push('bottom-3 left-3'); // Bottom Left
      if ([6].includes(val)) dots.push('top-1/2 left-3 -translate-y-1/2'); // Mid Left
      if ([6].includes(val)) dots.push('top-1/2 right-3 -translate-y-1/2'); // Mid Right

      return (
          <div className={`w-24 h-24 bg-white rounded-xl shadow-xl relative border border-slate-300 transition-transform duration-100 ${isRolling ? 'animate-spin' : ''}`}>
              {dots.map((pos, i) => (
                  <div key={i} className={`absolute w-5 h-5 bg-slate-800 rounded-full ${pos}`}></div>
              ))}
          </div>
      );
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-lg">
       {/* Scores */}
       <div className="flex w-full justify-between gap-4">
         <div className={`flex-1 p-4 rounded-xl border-2 flex flex-col items-center transition-colors ${turn === Player.ONE && !winner ? 'border-indigo-400 bg-indigo-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold mb-1">Player 1</div>
             <div className="text-4xl font-bold text-indigo-400">{scores[Player.ONE]}</div>
             <div className="w-full bg-slate-700 h-2 mt-2 rounded-full overflow-hidden">
                 <div className="bg-indigo-500 h-full transition-all duration-500" style={{width: `${Math.min(100, scores[Player.ONE])}%`}}></div>
             </div>
         </div>
         <div className={`flex-1 p-4 rounded-xl border-2 flex flex-col items-center transition-colors ${turn !== Player.ONE && !winner ? 'border-fuchsia-400 bg-fuchsia-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold mb-1">{gameMode === GameMode.PVE ? 'AI' : 'Player 2'}</div>
             <div className="text-4xl font-bold text-fuchsia-400">{scores[getOpponent()]}</div>
              <div className="w-full bg-slate-700 h-2 mt-2 rounded-full overflow-hidden">
                 <div className="bg-fuchsia-500 h-full transition-all duration-500" style={{width: `${Math.min(100, scores[getOpponent()])}%`}}></div>
             </div>
         </div>
      </div>

      {/* Active Turn Area */}
      <div className="bg-slate-800/50 p-8 rounded-3xl border border-slate-700 w-full flex flex-col items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
          
          {!winner ? (
              <>
                <DiceFace val={diceValue} />
                
                <div className="flex flex-col items-center">
                    <div className="text-sm text-slate-400 uppercase tracking-widest">Current Turn Score</div>
                    <div className={`text-5xl font-bold mt-2 transition-all ${currentTurnScore > 0 ? 'text-yellow-400 scale-110' : 'text-slate-600'}`}>
                        {currentTurnScore}
                    </div>
                </div>

                <div className="flex gap-4 mt-2 w-full">
                    <Button 
                        onClick={rollDice} 
                        variant="primary" 
                        className="flex-1 py-4 text-lg"
                        disabled={isRolling || (gameMode === GameMode.PVE && turn === Player.AI)}
                    >
                        🎲 Roll
                    </Button>
                    <Button 
                        onClick={holdScore} 
                        variant="secondary" 
                        className="flex-1 py-4 text-lg"
                        disabled={isRolling || currentTurnScore === 0 || (gameMode === GameMode.PVE && turn === Player.AI)}
                    >
                        📥 Hold
                    </Button>
                </div>
              </>
          ) : (
              <div className="text-center py-8 animate-fade-in">
                  <div className="text-6xl mb-4">🏆</div>
                  <div className="text-3xl font-bold text-emerald-400 mb-2">{winner}</div>
                  <div className="text-slate-400">First to 100 wins!</div>
              </div>
          )}
      </div>

      <div className="text-center text-slate-500 text-sm">
         Roll to accumulate points. If you roll a 1, you lose turn points! First to 100.
      </div>
    </div>
  );
};

export default PigGame;