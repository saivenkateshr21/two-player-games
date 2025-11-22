import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface ReversiProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const SIZE = 8;

const Reversi: React.FC<ReversiProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [board, setBoard] = useState<Player[][]>([]);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [winner, setWinner] = useState<string | null>(null);
  const [validMoves, setValidMoves] = useState<{r: number, c: number}[]>([]);
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });

  useEffect(() => {
    initializeGame();
  }, [resetSignal]);

  const getOpponent = (p: Player) => {
    if (p === Player.ONE) return gameMode === GameMode.PVE ? Player.AI : Player.TWO;
    return Player.ONE;
  };

  const initializeGame = () => {
    const newBoard = Array(SIZE).fill(null).map(() => Array(SIZE).fill(Player.NONE));
    // Starting position
    newBoard[3][3] = Player.ONE; // White (usually) - let's map P1 to Black/Dark
    newBoard[4][4] = Player.ONE;
    newBoard[3][4] = gameMode === GameMode.PVE ? Player.AI : Player.TWO;
    newBoard[4][3] = gameMode === GameMode.PVE ? Player.AI : Player.TWO;
    
    setBoard(newBoard);
    setTurn(Player.ONE);
    setWinner(null);
    updateScores(newBoard);
    
    // Calculate initial moves for P1
    const moves = getValidMoves(newBoard, Player.ONE);
    setValidMoves(moves);
  };

  const updateScores = (currentBoard: Player[][]) => {
    let p1 = 0;
    let p2 = 0;
    const opp = gameMode === GameMode.PVE ? Player.AI : Player.TWO;
    
    currentBoard.forEach(row => row.forEach(cell => {
      if (cell === Player.ONE) p1++;
      else if (cell === opp) p2++;
    }));
    
    setScores({ [Player.ONE]: p1, [opp]: p2, [Player.AI]: p2, [Player.TWO]: p2, [Player.NONE]: 0 });
  };

  // Check if a move is valid and return flipped discs
  const getFlips = (b: Player[][], r: number, c: number, player: Player): {r: number, c: number}[] => {
    if (b[r][c] !== Player.NONE) return [];
    
    const opponent = getOpponent(player);
    const directions = [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1],           [0, 1],
      [1, -1],  [1, 0],  [1, 1]
    ];
    
    let flips: {r: number, c: number}[] = [];

    directions.forEach(([dr, dc]) => {
      let currentFlips: {r: number, c: number}[] = [];
      let i = 1;
      while(true) {
        const nr = r + dr * i;
        const nc = c + dc * i;
        
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break;
        
        const cell = b[nr][nc];
        if (cell === Player.NONE) break;
        if (cell === opponent) {
          currentFlips.push({r: nr, c: nc});
        }
        if (cell === player) {
          // Found our own piece, commit flips
          if (currentFlips.length > 0) {
            flips = [...flips, ...currentFlips];
          }
          break;
        }
        i++;
      }
    });
    
    return flips;
  };

  const getValidMoves = (b: Player[][], player: Player) => {
    const moves: {r: number, c: number}[] = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (getFlips(b, r, c, player).length > 0) {
          moves.push({r, c});
        }
      }
    }
    return moves;
  };

  const handleCellClick = (r: number, c: number) => {
    if (winner) return;
    if (gameMode === GameMode.PVE && turn === Player.AI) return;
    
    const isValid = validMoves.some(m => m.r === r && m.c === c);
    if (!isValid) return;

    executeMove(r, c, turn);
  };

  const executeMove = (r: number, c: number, player: Player) => {
    const flips = getFlips(board, r, c, player);
    if (flips.length === 0) return; // Should be caught by valid check, but safety

    const newBoard = board.map(row => [...row]);
    newBoard[r][c] = player;
    flips.forEach(f => {
      newBoard[f.r][f.c] = player;
    });

    setBoard(newBoard);
    updateScores(newBoard);

    const opponent = getOpponent(player);
    let nextMoves = getValidMoves(newBoard, opponent);
    
    let nextTurn = opponent;
    let actionDesc = `${player === Player.AI ? 'AI' : player} placed at (${r+1},${c+1}) and flipped ${flips.length} discs.`;

    // Check pass
    if (nextMoves.length === 0) {
      // Opponent cannot move. Can current player move?
      const myMoves = getValidMoves(newBoard, player);
      if (myMoves.length === 0) {
        // GAME OVER
        handleGameOver(newBoard);
        return;
      } else {
        // Pass turn back to current player
        nextTurn = player;
        nextMoves = myMoves;
        actionDesc += ` ${opponent === Player.AI ? 'AI' : opponent} has no moves! Turn passed back.`;
      }
    }

    setTurn(nextTurn);
    setValidMoves(nextMoves);
    onGameStateChange(
      `P1: ${scores[Player.ONE]} - Opp: ${scores[getOpponent(Player.ONE)]}`, 
      actionDesc
    );
  };

  const handleGameOver = (finalBoard: Player[][]) => {
     let p1 = 0;
     let p2 = 0;
     const opp = getOpponent(Player.ONE);
     finalBoard.forEach(row => row.forEach(cell => {
        if (cell === Player.ONE) p1++;
        else if (cell === opp) p2++;
     }));

     let winMsg = '';
     if (p1 > p2) winMsg = "Player 1 Wins!";
     else if (p2 > p1) winMsg = `${gameMode === GameMode.PVE ? 'AI' : 'Player 2'} Wins!`;
     else winMsg = "It's a Draw!";

     setWinner(winMsg);
     onGameOver(winMsg);
     onGameStateChange(`Final: P1(${p1}) - Opp(${p2})`, `Game Over. ${winMsg}`);
  };

  // --- AI Logic ---
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
      const timer = setTimeout(() => {
        makeAIMove();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [turn, winner, board]);

  const makeAIMove = () => {
    if (validMoves.length === 0) return; // Should not happen due to pass logic

    let bestMove = validMoves[0];
    let bestScore = -Infinity;

    // Heuristic Weights
    const WEIGHTS = [
      [100, -20, 10,  5,  5, 10, -20, 100],
      [-20, -50, -2, -2, -2, -2, -50, -20],
      [ 10,  -2,  1,  1,  1,  1,  -2,  10],
      [  5,  -2,  1,  1,  1,  1,  -2,   5],
      [  5,  -2,  1,  1,  1,  1,  -2,   5],
      [ 10,  -2,  1,  1,  1,  1,  -2,  10],
      [-20, -50, -2, -2, -2, -2, -50, -20],
      [100, -20, 10,  5,  5, 10, -20, 100]
    ];

    if (difficulty === Difficulty.EASY) {
      bestMove = validMoves[Math.floor(Math.random() * validMoves.length)];
    } else {
      // Medium/Hard
      validMoves.forEach(move => {
        let score = 0;
        
        // 1. Positional Weight
        if (difficulty === Difficulty.HARD) {
           score += WEIGHTS[move.r][move.c];
        }

        // 2. Number of Flips
        const flips = getFlips(board, move.r, move.c, Player.AI).length;
        score += flips;

        if (score > bestScore) {
          bestScore = score;
          bestMove = move;
        }
      });
    }

    executeMove(bestMove.r, bestMove.c, Player.AI);
  };

  return (
    <div className="flex flex-col items-center gap-6">
       <div className="bg-emerald-800 p-2 rounded-lg shadow-2xl border-4 border-emerald-900">
          <div className="grid grid-cols-8 gap-1 bg-emerald-900">
             {board.map((row, r) => (
                row.map((cell, c) => {
                  const isPossible = !winner && turn !== getOpponent(Player.ONE) && validMoves.some(m => m.r === r && m.c === c);
                  return (
                    <div 
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      className={`
                         w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-emerald-600 flex items-center justify-center relative
                         ${isPossible ? 'cursor-pointer hover:bg-emerald-500' : ''}
                      `}
                    >
                       {cell !== Player.NONE && (
                         <div className={`
                            w-[80%] h-[80%] rounded-full shadow-lg transition-all duration-500 transform
                            ${cell === Player.ONE ? 'bg-slate-900' : 'bg-slate-100'}
                         `}></div>
                       )}
                       {isPossible && (
                         <div className="w-3 h-3 rounded-full bg-emerald-900/30"></div>
                       )}
                    </div>
                  );
                })
             ))}
          </div>
       </div>

       {/* Scoreboard */}
       <div className="flex w-full justify-between gap-4 max-w-md">
         <div className={`flex-1 p-3 rounded-lg border-2 flex justify-between items-center ${turn === Player.ONE && !winner ? 'border-indigo-400 bg-indigo-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-slate-900 rounded-full border border-slate-600"></div>
                <div className="text-xs text-slate-400 uppercase font-bold">Player 1</div>
             </div>
             <div className="text-2xl font-bold text-indigo-400">{scores[Player.ONE]}</div>
         </div>
         <div className={`flex-1 p-3 rounded-lg border-2 flex justify-between items-center ${turn !== Player.ONE && !winner ? 'border-fuchsia-400 bg-fuchsia-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-slate-100 rounded-full"></div>
                <div className="text-xs text-slate-400 uppercase font-bold">{gameMode === GameMode.PVE ? 'AI' : 'Player 2'}</div>
             </div>
             <div className="text-2xl font-bold text-fuchsia-400">{scores[getOpponent(Player.ONE)]}</div>
         </div>
      </div>

      <div className="text-xl font-semibold tracking-wide text-emerald-200 animate-fade-in">
        {winner ? winner : `${turn === Player.ONE ? 'Player 1' : (gameMode === GameMode.PVE ? 'AI' : 'Player 2')}'s Turn`}
      </div>
    </div>
  );
};

export default Reversi;