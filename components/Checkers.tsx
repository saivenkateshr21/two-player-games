import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface CheckersProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

interface Piece {
  player: Player;
  isKing: boolean;
}

interface Position {
  r: number;
  c: number;
}

const SIZE = 8;

const Checkers: React.FC<CheckersProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [board, setBoard] = useState<(Piece | null)[][]>([]);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [selectedPos, setSelectedPos] = useState<Position | null>(null);
  const [validMoves, setValidMoves] = useState<Position[]>([]);
  const [winner, setWinner] = useState<string | null>(null);
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 12, [Player.TWO]: 12, [Player.AI]: 12, [Player.NONE]: 0 });

  // Initialize
  useEffect(() => {
    const newBoard = Array(SIZE).fill(null).map(() => Array(SIZE).fill(null));
    const p2 = gameMode === GameMode.PVE ? Player.AI : Player.TWO;
    
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if ((r + c) % 2 === 1) {
          if (r < 3) newBoard[r][c] = { player: p2, isKing: false };
          if (r > 4) newBoard[r][c] = { player: Player.ONE, isKing: false };
        }
      }
    }
    setBoard(newBoard);
    setTurn(Player.ONE);
    setWinner(null);
    setSelectedPos(null);
    setValidMoves([]);
    setScores({ [Player.ONE]: 12, [p2]: 12, [Player.TWO]: 12, [Player.AI]: 12, [Player.NONE]: 0 });
  }, [resetSignal, gameMode]);

  const getOpponent = (p: Player) => {
    if (p === Player.ONE) return gameMode === GameMode.PVE ? Player.AI : Player.TWO;
    return Player.ONE;
  };

  const isValidPos = (r: number, c: number) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;

  const getAvailableMoves = (b: (Piece | null)[][], pos: Position): Position[] => {
    const piece = b[pos.r][pos.c];
    if (!piece) return [];

    const moves: Position[] = [];
    const opponent = getOpponent(piece.player);
    
    // Determine direction (P1 moves UP [-1], P2/AI moves DOWN [+1], Kings move both)
    const directions = [];
    if (piece.player === Player.ONE || piece.isKing) directions.push(-1);
    if (piece.player !== Player.ONE || piece.isKing) directions.push(1);

    directions.forEach(dr => {
      [-1, 1].forEach(dc => {
        // 1. Simple Move
        const r1 = pos.r + dr;
        const c1 = pos.c + dc;
        if (isValidPos(r1, c1) && b[r1][c1] === null) {
          moves.push({ r: r1, c: c1 });
        }

        // 2. Jump Capture
        const r2 = pos.r + (dr * 2);
        const c2 = pos.c + (dc * 2);
        if (isValidPos(r2, c2) && b[r2][c2] === null && b[r1][c1]?.player === opponent) {
          moves.push({ r: r2, c: c2 });
        }
      });
    });

    return moves;
  };

  const handleSquareClick = (r: number, c: number) => {
    if (winner) return;
    if (gameMode === GameMode.PVE && turn === Player.AI) return;

    const clickedPiece = board[r][c];

    // Select Piece
    if (clickedPiece && clickedPiece.player === turn) {
      setSelectedPos({ r, c });
      setValidMoves(getAvailableMoves(board, { r, c }));
      return;
    }

    // Move Piece
    if (!clickedPiece && selectedPos) {
      const isMoveValid = validMoves.some(m => m.r === r && m.c === c);
      if (isMoveValid) {
        executeMove(selectedPos, { r, c });
      }
    }
  };

  const executeMove = (from: Position, to: Position) => {
    const newBoard = board.map(row => row.map(p => p ? { ...p } : null));
    const piece = newBoard[from.r][from.c]!;
    const opponent = getOpponent(turn);

    // Move
    newBoard[to.r][to.c] = piece;
    newBoard[from.r][from.c] = null;

    // Promotion
    if ((piece.player === Player.ONE && to.r === 0) || 
        (piece.player !== Player.ONE && to.r === SIZE - 1)) {
      piece.isKing = true;
    }

    let captured = false;
    // Check Capture (Jump)
    if (Math.abs(to.r - from.r) === 2) {
      const midR = (from.r + to.r) / 2;
      const midC = (from.c + to.c) / 2;
      newBoard[midR][midC] = null;
      captured = true;
    }

    // Update Scores
    let p1Count = 0;
    let oppCount = 0;
    for(let r=0; r<SIZE; r++) {
        for(let c=0; c<SIZE; c++) {
            if (newBoard[r][c]?.player === Player.ONE) p1Count++;
            if (newBoard[r][c]?.player === opponent) oppCount++;
        }
    }
    setScores({ [Player.ONE]: p1Count, [opponent]: oppCount, [Player.TWO]: oppCount, [Player.AI]: oppCount, [Player.NONE]: 0 });
    
    setBoard(newBoard);
    setSelectedPos(null);
    setValidMoves([]);

    let actionDesc = `${turn === Player.AI ? 'AI' : turn} moved to (${to.r+1},${to.c+1})`;
    if (captured) actionDesc += " and captured a piece!";
    if (piece.isKing && !board[from.r][from.c]?.isKing) actionDesc += " King me!";

    // Check Win
    if (oppCount === 0) {
        const msg = `${turn === Player.AI ? 'AI' : turn} Wins!`;
        setWinner(msg);
        onGameOver(msg);
        onGameStateChange(`Final: ${p1Count} - ${oppCount}`, `${actionDesc} ${msg}`);
    } else if (p1Count === 0) {
        const msg = `${opponent === Player.AI ? 'AI' : opponent} Wins!`;
        setWinner(msg);
        onGameOver(msg);
        onGameStateChange(`Final: ${p1Count} - ${oppCount}`, `${actionDesc} ${msg}`);
    } else {
        const nextTurn = opponent;
        setTurn(nextTurn);
        onGameStateChange(`P1: ${p1Count} | Opp: ${oppCount}`, actionDesc);
    }
  };

  // AI Logic
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
      const timer = setTimeout(() => makeAIMove(), 1000);
      return () => clearTimeout(timer);
    }
  }, [turn, winner, board]);

  const makeAIMove = () => {
    // Find all AI pieces
    const aiPieces: { pos: Position, moves: Position[] }[] = [];
    for(let r=0; r<SIZE; r++) {
      for(let c=0; c<SIZE; c++) {
        if (board[r][c]?.player === Player.AI) {
          const moves = getAvailableMoves(board, { r, c });
          if (moves.length > 0) {
            aiPieces.push({ pos: { r, c }, moves });
          }
        }
      }
    }

    if (aiPieces.length === 0) {
        // AI cannot move, loss condition usually, or draw
        setWinner("Player 1 Wins!");
        onGameOver("Player 1 Wins!");
        return;
    }

    let chosenFrom: Position = aiPieces[0].pos;
    let chosenTo: Position = aiPieces[0].moves[0];
    let bestScore = -Infinity;

    // Heuristic Evaluation
    aiPieces.forEach(p => {
        p.moves.forEach(m => {
            let score = 0;
            
            // Capture Preference
            if (Math.abs(m.r - p.pos.r) === 2) score += 50;
            
            // Promotion Preference
            if (m.r === SIZE - 1 && !board[p.pos.r][p.pos.c]?.isKing) score += 30;

            // Center Control
            if (m.c >= 2 && m.c <= 5 && m.r >= 3 && m.r <= 4) score += 5;

            // Safety (Naive): Don't move to where you can be jumped immediately
            // This requires 1-ply lookahead, omitted for "basic" complexity, replaced with randomness
            
            if (difficulty === Difficulty.HARD) {
                 // Move towards opponent side
                 score += m.r; 
            }
            
            // Randomness
            score += Math.random() * 10;

            if (score > bestScore) {
                bestScore = score;
                chosenFrom = p.pos;
                chosenTo = m;
            }
        });
    });

    executeMove(chosenFrom, chosenTo);
  };

  return (
    <div className="flex flex-col items-center gap-6">
       <div className="bg-[#4e342e] p-3 rounded-lg shadow-2xl border-4 border-[#3e2723]">
          <div className="grid grid-cols-8 border-2 border-black">
             {board.map((row, r) => (
                row.map((cell, c) => {
                  const isDark = (r + c) % 2 === 1;
                  const isSelected = selectedPos?.r === r && selectedPos?.c === c;
                  const isValidMove = validMoves.some(m => m.r === r && m.c === c);
                  
                  return (
                    <div 
                      key={`${r}-${c}`}
                      onClick={() => handleSquareClick(r, c)}
                      className={`
                         w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 flex items-center justify-center relative
                         ${isDark ? 'bg-[#3e2723]' : 'bg-[#d7ccc8]'}
                         ${isValidMove ? 'cursor-pointer ring-inset ring-4 ring-green-400/50' : ''}
                         ${isSelected ? 'bg-[#5d4037]' : ''}
                      `}
                    >
                       {isValidMove && <div className="w-3 h-3 bg-green-500 rounded-full opacity-50"></div>}
                       
                       {cell && (
                         <div className={`
                            w-[80%] h-[80%] rounded-full shadow-lg flex items-center justify-center transition-all
                            ${cell.player === Player.ONE 
                                ? 'bg-red-600 ring-2 ring-red-800' 
                                : 'bg-slate-800 ring-2 ring-black'}
                            ${isSelected ? 'scale-110 brightness-110' : ''}
                         `}>
                            {cell.isKing && <span className="text-white text-lg md:text-xl">👑</span>}
                         </div>
                       )}
                    </div>
                  );
                })
             ))}
          </div>
       </div>

       {/* Scores */}
       <div className="flex w-full justify-between gap-4 max-w-md">
         <div className={`flex-1 p-3 rounded-lg border-2 flex flex-col items-center ${turn === Player.ONE && !winner ? 'border-indigo-400 bg-indigo-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold">Player 1 (Red)</div>
             <div className="text-2xl font-bold text-indigo-400">{scores[Player.ONE]}</div>
         </div>
         <div className={`flex-1 p-3 rounded-lg border-2 flex flex-col items-center ${turn !== Player.ONE && !winner ? 'border-fuchsia-400 bg-fuchsia-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold">{gameMode === GameMode.PVE ? 'AI (Black)' : 'Player 2 (Black)'}</div>
             <div className="text-2xl font-bold text-fuchsia-400">{scores[getOpponent(Player.ONE)]}</div>
         </div>
      </div>

      <div className="text-xl font-semibold tracking-wide text-orange-200 animate-fade-in">
         {winner ? winner : `${turn === Player.ONE ? 'Player 1' : (gameMode === GameMode.PVE ? 'AI' : 'Player 2')}'s Turn`}
      </div>
    </div>
  );
};

export default Checkers;