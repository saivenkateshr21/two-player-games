import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface DotsAndBoxesProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

// 3x3 Boxes = 4x4 Dots
const ROWS = 3;
const COLS = 3;

interface Line {
  r: number;
  c: number;
  orientation: 'h' | 'v';
}

const DotsAndBoxes: React.FC<DotsAndBoxesProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  // State - Initialize with correct dimensions to prevent "reading '0' of undefined" errors during first render
  const [hLines, setHLines] = useState<boolean[][]>(
    Array(ROWS + 1).fill(null).map(() => Array(COLS).fill(false))
  );
  const [vLines, setVLines] = useState<boolean[][]>(
    Array(ROWS).fill(null).map(() => Array(COLS + 1).fill(false))
  );
  const [boxes, setBoxes] = useState<Player[][]>(
    Array(ROWS).fill(null).map(() => Array(COLS).fill(Player.NONE))
  );
  
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
  const [winner, setWinner] = useState<string | null>(null);

  // Initialize / Reset
  useEffect(() => {
    setHLines(Array(ROWS + 1).fill(null).map(() => Array(COLS).fill(false)));
    setVLines(Array(ROWS).fill(null).map(() => Array(COLS + 1).fill(false)));
    setBoxes(Array(ROWS).fill(null).map(() => Array(COLS).fill(Player.NONE)));
    setTurn(Player.ONE);
    setScores({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
    setWinner(null);
  }, [resetSignal]);

  const getOpponent = () => gameMode === GameMode.PVE ? Player.AI : Player.TWO;

  const checkBoxCompletion = (h: boolean[][], v: boolean[][], currentBoxes: Player[][], currentPlayer: Player): { newBoxes: Player[][], completedCount: number } => {
    let count = 0;
    const nextBoxes = currentBoxes.map(row => [...row]);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (nextBoxes[r][c] === Player.NONE) {
          // A box is r,c. It needs Top(h[r][c]), Bottom(h[r+1][c]), Left(v[r][c]), Right(v[r][c+1])
          const top = h[r][c];
          const bottom = h[r + 1][c];
          const left = v[r][c];
          const right = v[r][c + 1];

          if (top && bottom && left && right) {
            nextBoxes[r][c] = currentPlayer;
            count++;
          }
        }
      }
    }
    return { newBoxes: nextBoxes, completedCount: count };
  };

  const handleLineClick = (r: number, c: number, orientation: 'h' | 'v') => {
    if (winner) return;
    
    // Safe check for array bounds/existence just in case
    if (orientation === 'h') {
        if (!hLines[r] || hLines[r][c]) return; 
    } else {
        if (!vLines[r] || vLines[r][c]) return;
    }

    // Prevent human from clicking during AI turn
    if (gameMode === GameMode.PVE && turn === Player.AI) return;

    processMove(r, c, orientation, turn);
  };

  const processMove = (r: number, c: number, orientation: 'h' | 'v', player: Player) => {
    const nextH = hLines.map(row => [...row]);
    const nextV = vLines.map(row => [...row]);

    if (orientation === 'h') nextH[r][c] = true;
    else nextV[r][c] = true;

    setHLines(nextH);
    setVLines(nextV);

    const { newBoxes, completedCount } = checkBoxCompletion(nextH, nextV, boxes, player);
    
    const lineDesc = orientation === 'h' ? `Horizontal line at row ${r}, col ${c}` : `Vertical line at row ${r}, col ${c}`;
    let actionDesc = `${player === Player.AI ? 'AI' : player} drew ${lineDesc}`;

    if (completedCount > 0) {
      setBoxes(newBoxes);
      const newScores = { ...scores, [player]: scores[player] + completedCount };
      setScores(newScores);
      actionDesc += ` and captured ${completedCount} box(es)!`;

      // Check Game Over
      const totalBoxes = ROWS * COLS;
      const takenBoxes = newScores[Player.ONE] + newScores[getOpponent()];
      
      if (takenBoxes === totalBoxes) {
        let winMsg = '';
        if (newScores[Player.ONE] > newScores[getOpponent()]) winMsg = 'Player 1 Wins!';
        else if (newScores[getOpponent()] > newScores[Player.ONE]) winMsg = `${gameMode === GameMode.PVE ? 'AI' : 'Player 2'} Wins!`;
        else winMsg = "It's a Draw!";
        
        setWinner(winMsg);
        onGameOver(winMsg);
        onGameStateChange(getReadableState(newScores), `${actionDesc} Game Over.`);
      } else {
        // Same player goes again
        onGameStateChange(getReadableState(newScores), `${actionDesc} Extra turn!`);
        // If AI got a point, it triggers effect again naturally because turn didn't change
      }
    } else {
      // Swap turn
      const nextTurn = player === Player.ONE ? getOpponent() : Player.ONE;
      setTurn(nextTurn);
      onGameStateChange(getReadableState(scores), actionDesc);
    }
  };

  const getReadableState = (currentScores: any) => {
    return `P1 Score: ${currentScores[Player.ONE]}, Opponent Score: ${currentScores[getOpponent()]}. Remaining Boxes: ${(ROWS * COLS) - (currentScores[Player.ONE] + currentScores[getOpponent()])}`;
  };

  // AI Logic
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
      const timer = setTimeout(() => {
        makeAIMove();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [turn, hLines, vLines, boxes, winner]);

  const makeAIMove = () => {
    const availableMoves: Line[] = [];
    
    // Gather all empty lines
    for(let r=0; r<=ROWS; r++) {
        for(let c=0; c<COLS; c++) {
            // Ensure array exists before accessing
            if(hLines[r] && !hLines[r][c]) availableMoves.push({r, c, orientation: 'h'});
        }
    }
    for(let r=0; r<ROWS; r++) {
        for(let c=0; c<=COLS; c++) {
            // Ensure array exists before accessing
            if(vLines[r] && !vLines[r][c]) availableMoves.push({r, c, orientation: 'v'});
        }
    }

    if (availableMoves.length === 0) return;

    let chosenMove: Line | null = null;

    // Helper to check if a move completes a box
    const completesBox = (move: Line): boolean => {
       const nextH = hLines.map(row => [...row]);
       const nextV = vLines.map(row => [...row]);
       if(move.orientation === 'h') nextH[move.r][move.c] = true;
       else nextV[move.r][move.c] = true;
       const result = checkBoxCompletion(nextH, nextV, boxes, Player.AI);
       return result.completedCount > 0;
    };

    // Helper to check if a move GIVES AWAY a box (makes a box have 3 sides)
    const givesAwayBox = (move: Line): boolean => {
        // Simulate the move
       const nextH = hLines.map(row => [...row]);
       const nextV = vLines.map(row => [...row]);
       if(move.orientation === 'h') nextH[move.r][move.c] = true;
       else nextV[move.r][move.c] = true;
       
       // Check all boxes to see if any became "3 sides"
       for(let r=0; r<ROWS; r++){
           for(let c=0; c<COLS; c++){
               if(boxes[r][c] !== Player.NONE) continue; // already taken
               let sides = 0;
               if(nextH[r][c]) sides++;
               if(nextH[r+1][c]) sides++;
               if(nextV[r][c]) sides++;
               if(nextV[r][c+1]) sides++;
               if(sides === 3) return true; // Bad move!
           }
       }
       return false;
    };

    // --- AI STRATEGY ---
    
    // 1. Always take a box if possible (All difficulties)
    const scoringMoves = availableMoves.filter(m => completesBox(m));
    if (scoringMoves.length > 0) {
        chosenMove = scoringMoves[0];
    } else {
        // 2. If no points, try not to give points
        if (difficulty === Difficulty.HARD || difficulty === Difficulty.MEDIUM) {
            const safeMoves = availableMoves.filter(m => !givesAwayBox(m));
            if (safeMoves.length > 0) {
                chosenMove = safeMoves[Math.floor(Math.random() * safeMoves.length)];
            } else {
                // Forced to give away, pick random
                chosenMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
            }
        } else {
            // Easy: Random
            chosenMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
        }
    }
    
    if (chosenMove) {
        processMove(chosenMove.r, chosenMove.c, chosenMove.orientation, Player.AI);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 select-none">
      <div className="bg-slate-800 p-6 rounded-xl shadow-2xl border-2 border-slate-700">
        <div className="flex flex-col">
          {Array.from({ length: ROWS }).map((_, r) => (
            <React.Fragment key={`row-${r}`}>
              {/* Horizontal Lines Row */}
              <div className="flex items-center">
                {Array.from({ length: COLS }).map((_, c) => (
                  <React.Fragment key={`h-${r}-${c}`}>
                    {/* Dot */}
                    <div className="w-4 h-4 bg-slate-400 rounded-full z-10"></div>
                    {/* H-Line */}
                    <div 
                      onClick={() => handleLineClick(r, c, 'h')}
                      className={`h-4 w-16 sm:w-20 cursor-pointer transition-all duration-200 
                        ${hLines[r] && hLines[r][c] ? 'bg-slate-200 shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'bg-slate-700/50 hover:bg-indigo-500/50'}
                      `}
                    />
                  </React.Fragment>
                ))}
                {/* Last Dot */}
                <div className="w-4 h-4 bg-slate-400 rounded-full z-10"></div>
              </div>

              {/* Vertical Lines + Boxes Row */}
              <div className="flex items-center h-16 sm:h-20">
                {Array.from({ length: COLS }).map((_, c) => (
                  <React.Fragment key={`v-${r}-${c}`}>
                     {/* V-Line */}
                     <div 
                        onClick={() => handleLineClick(r, c, 'v')}
                        className={`w-4 h-full cursor-pointer transition-all duration-200 
                            ${vLines[r] && vLines[r][c] ? 'bg-slate-200 shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'bg-slate-700/50 hover:bg-indigo-500/50'}
                        `}
                     />
                     {/* Box */}
                     <div className={`w-16 sm:w-20 h-full flex items-center justify-center transition-all duration-500
                        ${boxes[r] && boxes[r][c] === Player.ONE ? 'bg-indigo-600/80' : ''}
                        ${boxes[r] && (boxes[r][c] === Player.TWO || boxes[r][c] === Player.AI) ? 'bg-fuchsia-600/80' : ''}
                     `}>
                        {boxes[r] && boxes[r][c] !== Player.NONE && (
                            <span className="font-bold text-white opacity-50 text-2xl">
                                {boxes[r][c] === Player.ONE ? 'P1' : (gameMode === GameMode.PVE ? 'AI' : 'P2')}
                            </span>
                        )}
                     </div>
                  </React.Fragment>
                ))}
                {/* Last V-Line */}
                <div 
                   onClick={() => handleLineClick(r, COLS, 'v')}
                   className={`w-4 h-full cursor-pointer transition-all duration-200 
                        ${vLines[r] && vLines[r][COLS] ? 'bg-slate-200 shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'bg-slate-700/50 hover:bg-indigo-500/50'}
                   `}
                />
              </div>
            </React.Fragment>
          ))}

          {/* Final Bottom Row of Dots/H-Lines */}
           <div className="flex items-center">
                {Array.from({ length: COLS }).map((_, c) => (
                  <React.Fragment key={`h-${ROWS}-${c}`}>
                    <div className="w-4 h-4 bg-slate-400 rounded-full z-10"></div>
                    <div 
                      onClick={() => handleLineClick(ROWS, c, 'h')}
                      className={`h-4 w-16 sm:w-20 cursor-pointer transition-all duration-200 
                        ${hLines[ROWS] && hLines[ROWS][c] ? 'bg-slate-200 shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'bg-slate-700/50 hover:bg-indigo-500/50'}
                      `}
                    />
                  </React.Fragment>
                ))}
                <div className="w-4 h-4 bg-slate-400 rounded-full z-10"></div>
            </div>
        </div>
      </div>

      {/* Scoreboard */}
      <div className="flex w-full justify-between gap-4 max-w-md">
         <div className={`flex-1 p-3 rounded-lg border-2 ${turn === Player.ONE && !winner ? 'border-indigo-400 bg-indigo-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold">Player 1</div>
             <div className="text-3xl font-bold text-indigo-400">{scores[Player.ONE]}</div>
         </div>
         <div className={`flex-1 p-3 rounded-lg border-2 ${turn !== Player.ONE && !winner ? 'border-fuchsia-400 bg-fuchsia-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold">{gameMode === GameMode.PVE ? 'AI' : 'Player 2'}</div>
             <div className="text-3xl font-bold text-fuchsia-400">{scores[getOpponent()]}</div>
         </div>
      </div>
      
      <div className="text-xl font-semibold tracking-wide text-indigo-200 animate-fade-in">
        {winner ? winner : `${turn === Player.ONE ? 'Player 1' : (gameMode === GameMode.PVE ? 'AI' : 'Player 2')}'s Turn`}
      </div>
    </div>
  );
};

export default DotsAndBoxes;