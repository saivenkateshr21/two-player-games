import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface GomokuProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

// 12x12 Grid for mobile friendliness while maintaining depth
const SIZE = 12;
const WIN_COUNT = 5;

const Gomoku: React.FC<GomokuProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [board, setBoard] = useState<Player[][]>([]);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [winner, setWinner] = useState<string | null>(null);
  const [winningLine, setWinningLine] = useState<{r: number, c: number}[]>([]);

  useEffect(() => {
    initializeGame();
  }, [resetSignal]);

  const initializeGame = () => {
    setBoard(Array(SIZE).fill(null).map(() => Array(SIZE).fill(Player.NONE)));
    setTurn(Player.ONE);
    setWinner(null);
    setWinningLine([]);
  };

  const getOpponent = () => gameMode === GameMode.PVE ? Player.AI : Player.TWO;

  // --- Win Check Logic ---
  const checkWin = (b: Player[][], r: number, c: number, p: Player) => {
    const directions = [
      [0, 1],   // Horizontal
      [1, 0],   // Vertical
      [1, 1],   // Diagonal \
      [1, -1]   // Diagonal /
    ];

    for (const [dr, dc] of directions) {
      let count = 1;
      let line = [{r, c}];

      // Check forward
      for (let i = 1; i < WIN_COUNT; i++) {
        const nr = r + dr * i;
        const nc = c + dc * i;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && b[nr][nc] === p) {
          count++;
          line.push({r: nr, c: nc});
        } else break;
      }
      // Check backward
      for (let i = 1; i < WIN_COUNT; i++) {
        const nr = r - dr * i;
        const nc = c - dc * i;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && b[nr][nc] === p) {
          count++;
          line.push({r: nr, c: nc});
        } else break;
      }

      if (count >= WIN_COUNT) {
        return line;
      }
    }
    return null;
  };

  const handleCellClick = (r: number, c: number) => {
    if (winner || board[r][c] !== Player.NONE) return;
    if (gameMode === GameMode.PVE && turn === Player.AI) return;

    placeStone(r, c, turn);
  };

  const placeStone = (r: number, c: number, p: Player) => {
    const newBoard = board.map(row => [...row]);
    newBoard[r][c] = p;
    setBoard(newBoard);

    const line = checkWin(newBoard, r, c, p);
    
    const playerName = p === Player.AI ? 'AI' : p;
    const oppName = p === Player.ONE ? getOpponent() : Player.ONE;
    const actionDesc = `${playerName} placed a stone at (${r + 1}, ${c + 1})`;
    const boardState = `Turn: ${oppName}. Last: ${playerName} at ${r},${c}`;

    if (line) {
      setWinningLine(line);
      let winMsg = '';
      if (p === Player.ONE) winMsg = 'Player 1 Wins!';
      else if (p === Player.AI) winMsg = 'AI Wins!';
      else winMsg = 'Player 2 Wins!';
      
      setWinner(winMsg);
      onGameOver(winMsg);
      onGameStateChange(boardState, `${actionDesc}. ${winMsg}`);
    } else {
        // Check Draw
        if(newBoard.every(row => row.every(cell => cell !== Player.NONE))) {
            setWinner("Draw");
            onGameOver("It's a Draw!");
            onGameStateChange(boardState, `${actionDesc}. It's a Draw!`);
            return;
        }

        const nextTurn = p === Player.ONE ? getOpponent() : Player.ONE;
        setTurn(nextTurn);
        onGameStateChange(boardState, actionDesc);
    }
  };

  // --- AI Logic ---
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
      const timer = setTimeout(() => {
        makeAIMove();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [turn, winner, board]);

  const evaluateBoard = (b: Player[][], p: Player): number => {
    // Simple heuristic scoring
    // We scan mainly for consecutive lines
    let score = 0;
    const opp = p === Player.AI ? Player.ONE : Player.AI;

    // Helper to score a sequence
    const scoreSequence = (count: number, openEnds: number, isMe: boolean) => {
        if (count >= 5) return isMe ? 100000 : 100000;
        if (count === 4) {
            if (openEnds === 2) return isMe ? 10000 : 50000; // I win or BLOCK NOW
            if (openEnds === 1) return isMe ? 1000 : 5000; // Block forced win
        }
        if (count === 3) {
            if (openEnds === 2) return isMe ? 500 : 1000; // Block open 3
            if (openEnds === 1) return isMe ? 50 : 100;
        }
        if (count === 2 && openEnds === 2) return isMe ? 50 : 50;
        return 0;
    };

    // Horizontal, Vertical, Diagonal Checks
    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
    
    // Simplify: Just check segments around occupied cells?
    // Full scan for accuracy
    // (Implementation omitted for brevity, using simpler per-move eval below)
    return 0;
  };

  const makeAIMove = () => {
    const emptySpots: {r: number, c: number, score: number}[] = [];
    
    // Only check spots adjacent to existing stones to save performance (radius 2)
    const bounds = { minR: SIZE, maxR: -1, minC: SIZE, maxC: -1 };
    let hasStones = false;
    for(let r=0; r<SIZE; r++){
        for(let c=0; c<SIZE; c++){
            if(board[r][c] !== Player.NONE){
                hasStones = true;
                bounds.minR = Math.min(bounds.minR, r);
                bounds.maxR = Math.max(bounds.maxR, r);
                bounds.minC = Math.min(bounds.minC, c);
                bounds.maxC = Math.max(bounds.maxC, c);
            }
        }
    }

    if (!hasStones) {
        // Center start
        placeStone(Math.floor(SIZE/2), Math.floor(SIZE/2), Player.AI);
        return;
    }

    const searchRadius = 2;
    const startR = Math.max(0, bounds.minR - searchRadius);
    const endR = Math.min(SIZE-1, bounds.maxR + searchRadius);
    const startC = Math.max(0, bounds.minC - searchRadius);
    const endC = Math.min(SIZE-1, bounds.maxC + searchRadius);

    for(let r=startR; r<=endR; r++) {
        for(let c=startC; c<=endC; c++) {
            if(board[r][c] === Player.NONE) {
                let score = 0;
                if (difficulty === Difficulty.EASY) {
                     score = Math.random();
                } else {
                     // Heuristic for Medium/Hard
                     score = evaluateMove(r, c);
                }
                emptySpots.push({r, c, score});
            }
        }
    }

    emptySpots.sort((a, b) => b.score - a.score);
    
    if(emptySpots.length > 0) {
        // Add a little randomness for variation if scores are close
        const topMoves = emptySpots.filter(m => m.score >= emptySpots[0].score * 0.9);
        const pick = topMoves[Math.floor(Math.random() * topMoves.length)];
        placeStone(pick.r, pick.c, Player.AI);
    }
  };

  // Evaluate how good a specific move is at (r,c) for AI
  const evaluateMove = (r: number, c: number): number => {
    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
    let totalScore = 0;

    // Check both perspectives: 
    // 1. How good is this for AI (Attack)
    // 2. How good is this for Opponent (Block) - Weight this higher usually to survive
    
    [Player.AI, Player.ONE].forEach(who => {
        const isMe = who === Player.AI;
        // Block factor higher for hard mode
        const multiplier = isMe ? 1.0 : (difficulty === Difficulty.HARD ? 1.2 : 1.0); 

        directions.forEach(([dr, dc]) => {
            let count = 1; // Include the stone we are placing
            let openEnds = 0;
            
            // Check Backward
            let i = 1;
            while(true) {
                const nr = r - dr*i;
                const nc = c - dc*i;
                if(nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break;
                if(board[nr][nc] === who) count++;
                else {
                    if(board[nr][nc] === Player.NONE) openEnds++;
                    break;
                }
                i++;
            }
            
            // Check Forward
            let j = 1;
            while(true) {
                const nr = r + dr*j;
                const nc = c + dc*j;
                if(nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break;
                if(board[nr][nc] === who) count++;
                else {
                    if(board[nr][nc] === Player.NONE) openEnds++;
                    break;
                }
                j++;
            }

            // Scoring
            if (count >= 5) totalScore += 100000 * multiplier;
            else if (count === 4) {
                 if (openEnds >= 1) totalScore += 10000 * multiplier; // Force block or win
                 else totalScore += 1000; // Dead 4
            }
            else if (count === 3) {
                 if (openEnds === 2) totalScore += 5000 * multiplier; // Open 3 is deadly
                 else if (openEnds === 1) totalScore += 100 * multiplier;
            }
            else if (count === 2 && openEnds === 2) totalScore += 50 * multiplier;
        });
    });
    
    // Positional bias (center is better)
    const centerDist = Math.abs(r - SIZE/2) + Math.abs(c - SIZE/2);
    totalScore -= centerDist; 

    return totalScore;
  };

  return (
    <div className="flex flex-col items-center gap-6 select-none">
      <div className="bg-[#eecfa1] p-2 sm:p-4 rounded-sm shadow-2xl border-4 border-[#8b4513]">
        <div className="grid grid-cols-12 gap-[1px] sm:gap-[2px] bg-[#d2b48c]">
            {board.map((row, r) => (
                row.map((cell, c) => {
                    const isWinningPiece = winningLine.some(w => w.r === r && w.c === c);
                    return (
                        <div 
                            key={`${r}-${c}`}
                            onClick={() => handleCellClick(r, c)}
                            className={`
                                w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 flex items-center justify-center cursor-pointer relative
                                border-[0.5px] border-[#8b4513]/20
                            `}
                        >
                             {/* Grid Lines */}
                             <div className="absolute w-full h-[1px] bg-[#8b4513] z-0"></div>
                             <div className="absolute h-full w-[1px] bg-[#8b4513] z-0"></div>
                             
                             {/* Dot for visual aid at intersections */}
                             {(r===3||r===8)&&(c===3||c===8) && <div className="absolute w-1.5 h-1.5 rounded-full bg-[#8b4513]"></div>}

                             {/* Stone */}
                             {cell !== Player.NONE && (
                                 <div className={`
                                    w-[85%] h-[85%] rounded-full z-10 shadow-md transform transition-all duration-200
                                    ${cell === Player.ONE 
                                        ? 'bg-slate-900 shadow-black/50 radial-highlight-black' 
                                        : 'bg-slate-100 shadow-black/30 radial-highlight-white'}
                                    ${isWinningPiece ? 'ring-4 ring-green-500 scale-110' : ''}
                                 `}></div>
                             )}
                        </div>
                    );
                })
            ))}
        </div>
      </div>

      <div className="text-xl font-semibold tracking-wide text-indigo-200 animate-fade-in">
        {winner ? (
            <span className="text-emerald-400">{winner}</span>
        ) : (
            <span>
                {turn === Player.ONE ? 'Player 1 (Black)' : (gameMode === GameMode.PVE ? 'AI (White)' : 'Player 2 (White)')}
            </span>
        )}
      </div>

      <style>{`
        .radial-highlight-black {
            background: radial-gradient(circle at 30% 30%, #475569, #0f172a);
        }
        .radial-highlight-white {
            background: radial-gradient(circle at 30% 30%, #ffffff, #cbd5e1);
        }
      `}</style>
    </div>
  );
};

export default Gomoku;