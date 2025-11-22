import React, { useState, useEffect } from 'react';
import { Player, C4Disc, GameMode, Difficulty } from '../types';

interface ConnectFourProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const ROWS = 6;
const COLS = 7;

// Pure Helper for checking wins
const checkBoardWin = (b: C4Disc[][], r: number, c: number, player: C4Disc) => {
  const directions = [
    [0, 1], [1, 0], [1, 1], [1, -1]
  ];
  for (const [dr, dc] of directions) {
    let count = 1;
    for (let i = 1; i < 4; i++) {
      const nr = r + dr * i;
      const nc = c + dc * i;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === player) count++;
      else break;
    }
    for (let i = 1; i < 4; i++) {
      const nr = r - dr * i;
      const nc = c - dc * i;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === player) count++;
      else break;
    }
    if (count >= 4) return true;
  }
  return false;
};

const getNextRow = (b: C4Disc[][], c: number) => {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (b[r][c] === C4Disc.EMPTY) return r;
  }
  return -1;
};

// Basic Scoring Heuristic for Minimax
const scoreWindow = (window: C4Disc[], piece: C4Disc) => {
  let score = 0;
  const oppPiece = piece === C4Disc.YELLOW ? C4Disc.RED : C4Disc.YELLOW;

  let countPiece = window.filter(p => p === piece).length;
  let countEmpty = window.filter(p => p === C4Disc.EMPTY).length;
  let countOpp = window.filter(p => p === oppPiece).length;

  if (countPiece === 4) score += 100;
  else if (countPiece === 3 && countEmpty === 1) score += 5;
  else if (countPiece === 2 && countEmpty === 2) score += 2;

  if (countOpp === 3 && countEmpty === 1) score -= 4;

  return score;
};

const scorePosition = (board: C4Disc[][], piece: C4Disc) => {
  let score = 0;
  
  // Center Column preference
  const centerArray = board.map(row => row[3]);
  const centerCount = centerArray.filter(x => x === piece).length;
  score += centerCount * 3;

  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      const window = [board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]];
      score += scoreWindow(window, piece);
    }
  }
  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 3; r++) {
      const window = [board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]];
      score += scoreWindow(window, piece);
    }
  }
  // Diagonals
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
       const w1 = [board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]];
       score += scoreWindow(w1, piece);
    }
    for (let c = 0; c < COLS - 3; c++) {
       const w2 = [board[r+3][c], board[r+2][c+1], board[r+1][c+2], board[r][c+3]];
       score += scoreWindow(w2, piece);
    }
  }
  return score;
};

// Minimax logic for Connect Four (Depth limited)
const minimax = (board: C4Disc[][], depth: number, maximizingPlayer: boolean): number => {
  const validCols = [];
  for (let c = 0; c < COLS; c++) if (board[0][c] === C4Disc.EMPTY) validCols.push(c);
  
  // Check terminal nodes (not full implementation, just depth limit or immediate logic for now in scoring)
  if (depth === 0 || validCols.length === 0) {
    return scorePosition(board, C4Disc.YELLOW);
  }

  if (maximizingPlayer) {
    let value = -Infinity;
    for (let col of validCols) {
      const row = getNextRow(board, col);
      const newBoard = board.map(r => [...r]);
      newBoard[row][col] = C4Disc.YELLOW;
      
      // Check immediate win to prune
      if (checkBoardWin(newBoard, row, col, C4Disc.YELLOW)) return 100000;

      value = Math.max(value, minimax(newBoard, depth - 1, false));
    }
    return value;
  } else {
    let value = Infinity;
    for (let col of validCols) {
      const row = getNextRow(board, col);
      const newBoard = board.map(r => [...r]);
      newBoard[row][col] = C4Disc.RED;

      // Check immediate loss to prune
      if (checkBoardWin(newBoard, row, col, C4Disc.RED)) return -100000;

      value = Math.min(value, minimax(newBoard, depth - 1, true));
    }
    return value;
  }
};


const getComputerMove = (board: C4Disc[][], difficulty: Difficulty): number => {
  const validCols: number[] = [];
  for (let c = 0; c < COLS; c++) {
    if (board[0][c] === C4Disc.EMPTY) validCols.push(c);
  }

  if (validCols.length === 0) return -1;

  // --- EASY: Completely Random ---
  if (difficulty === Difficulty.EASY) {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  // --- MEDIUM: 1-Step Lookahead (Win or Block) ---
  if (difficulty === Difficulty.MEDIUM) {
    // 1. Check for winning move
    for (const c of validCols) {
      const r = getNextRow(board, c);
      if (r !== -1 && checkBoardWin(board, r, c, C4Disc.YELLOW)) return c;
    }
    // 2. Check for blocking opponent win
    for (const c of validCols) {
      const r = getNextRow(board, c);
      if (r !== -1 && checkBoardWin(board, r, c, C4Disc.RED)) return c;
    }
    // 3. Random
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  // --- HARD: Minimax (Depth Limited) ---
  if (difficulty === Difficulty.HARD) {
    let bestScore = -Infinity;
    let bestCol = validCols[0];

    // If there is a direct win, take it immediately
    for (const c of validCols) {
        const r = getNextRow(board, c);
        if (r !== -1 && checkBoardWin(board, r, c, C4Disc.YELLOW)) return c;
    }
     // If there is a direct loss block it immediately
    for (const c of validCols) {
        const r = getNextRow(board, c);
        if (r !== -1 && checkBoardWin(board, r, c, C4Disc.RED)) return c;
    }

    // Otherwise run Minimax (Depth 3 for performance)
    for (let col of validCols) {
      const row = getNextRow(board, col);
      const newBoard = board.map(r => [...r]);
      newBoard[row][col] = C4Disc.YELLOW;
      
      const score = minimax(newBoard, 3, false);
      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
    }
    return bestCol;
  }

  return validCols[0];
};

const ConnectFour: React.FC<ConnectFourProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [board, setBoard] = useState<C4Disc[][]>(
    Array.from({ length: ROWS }, () => Array(COLS).fill(C4Disc.EMPTY))
  );
  const [isRedNext, setIsRedNext] = useState<boolean>(true);
  const [winner, setWinner] = useState<C4Disc | 'DRAW' | null>(null);

  useEffect(() => {
    setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(C4Disc.EMPTY)));
    setIsRedNext(true);
    setWinner(null);
  }, [resetSignal]);

  const dropDisc = (colIndex: number) => {
    if (winner) return;

    const newBoard = board.map(row => [...row]);
    let rowIndex = -1;

    for (let r = ROWS - 1; r >= 0; r--) {
      if (newBoard[r][colIndex] === C4Disc.EMPTY) {
        rowIndex = r;
        break;
      }
    }

    if (rowIndex === -1) return;

    const currentPlayerDisc = isRedNext ? C4Disc.RED : C4Disc.YELLOW;
    newBoard[rowIndex][colIndex] = currentPlayerDisc;
    setBoard(newBoard);

    let currentPlayerName = isRedNext ? Player.ONE : Player.TWO;
    if (gameMode === GameMode.PVE && !isRedNext) currentPlayerName = Player.AI;

    const readableBoard = `Column ${colIndex + 1} filled at height ${ROWS - rowIndex}`;
    const actionDescription = `${currentPlayerName} dropped ${currentPlayerDisc} into column ${colIndex + 1}`;

    if (checkBoardWin(newBoard, rowIndex, colIndex, currentPlayerDisc)) {
      setWinner(currentPlayerDisc);
      const msg = gameMode === GameMode.PVE && currentPlayerDisc === C4Disc.YELLOW 
        ? "AI Wins!" 
        : `${currentPlayerName} Wins!`;
      onGameStateChange(readableBoard, `${actionDescription}. GAME OVER: ${msg}`);
      onGameOver(msg);
    } else if (newBoard.every(row => row.every(cell => cell !== C4Disc.EMPTY))) {
      setWinner('DRAW');
      const msg = "It's a Draw!";
      onGameStateChange(readableBoard, `${actionDescription}. GAME OVER: ${msg}`);
      onGameOver(msg);
    } else {
      setIsRedNext(!isRedNext);
      onGameStateChange(readableBoard, actionDescription);
    }
  };

  const handleColumnClick = (colIndex: number) => {
    if (gameMode === GameMode.PVE && !isRedNext) return; // AI Turn block
    dropDisc(colIndex);
  };

  // AI Turn
  useEffect(() => {
    if (gameMode === GameMode.PVE && !isRedNext && !winner) {
      const timer = setTimeout(() => {
        const col = getComputerMove(board, difficulty);
        if (col !== undefined) dropDisc(col);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [isRedNext, winner, gameMode, board]);

  return (
    <div className="flex flex-col items-center gap-6">
       <div className="bg-blue-700 p-4 rounded-xl shadow-2xl border-4 border-blue-800 inline-block">
        {board.map((row, rIdx) => (
          <div key={rIdx} className="flex">
            {row.map((cell, cIdx) => (
              <div 
                key={cIdx} 
                className={`w-10 h-10 sm:w-14 sm:h-14 bg-blue-700 flex items-center justify-center p-1 
                  ${(!winner && !(gameMode === GameMode.PVE && !isRedNext)) ? 'cursor-pointer hover:brightness-110' : ''}`}
                onClick={() => handleColumnClick(cIdx)}
              >
                <div className={`
                  w-full h-full rounded-full shadow-inner transition-all duration-500
                  ${cell === C4Disc.EMPTY ? 'bg-slate-900' : ''}
                  ${cell === C4Disc.RED ? 'bg-red-500 border-2 border-red-700' : ''}
                  ${cell === C4Disc.YELLOW ? 'bg-yellow-400 border-2 border-yellow-600' : ''}
                `}></div>
              </div>
            ))}
          </div>
        ))}
      </div>
       
      <div className="text-xl font-semibold tracking-wide text-blue-200">
        {winner 
          ? (winner === 'DRAW' ? "Draw!" : `Winner: ${gameMode === GameMode.PVE && winner === C4Disc.YELLOW ? 'AI' : winner}`) 
          : `Turn: ${isRedNext ? Player.ONE : (gameMode === GameMode.PVE ? Player.AI : Player.TWO)} (${isRedNext ? 'Red' : 'Yellow'})`}
      </div>
    </div>
  );
};

export default ConnectFour;