import React, { useState, useEffect } from 'react';
import { Player, TTTMark, GameMode, Difficulty } from '../types';

interface TicTacToeProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Helper for checking win/draw state
const checkWinner = (squares: TTTMark[]) => {
  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  if (!squares.includes(TTTMark.EMPTY)) return 'DRAW';
  return null;
};

// Minimax algorithm for Hard Mode
const minimax = (board: TTTMark[], depth: number, isMaximizing: boolean): number => {
  const result = checkWinner(board);
  if (result === TTTMark.O) return 10 - depth; // AI wins
  if (result === TTTMark.X) return depth - 10; // Player wins
  if (result === 'DRAW') return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === TTTMark.EMPTY) {
        board[i] = TTTMark.O;
        const score = minimax(board, depth + 1, false);
        board[i] = TTTMark.EMPTY;
        bestScore = Math.max(score, bestScore);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === TTTMark.EMPTY) {
        board[i] = TTTMark.X;
        const score = minimax(board, depth + 1, true);
        board[i] = TTTMark.EMPTY;
        bestScore = Math.min(score, bestScore);
      }
    }
    return bestScore;
  }
};

const getBestMove = (squares: TTTMark[], difficulty: Difficulty): number => {
  const available = squares.map((v, i) => v === TTTMark.EMPTY ? i : null).filter(v => v !== null) as number[];
  
  if (available.length === 0) return -1;

  // --- EASY: Random ---
  if (difficulty === Difficulty.EASY) {
    return available[Math.floor(Math.random() * available.length)];
  }

  // --- HARD: Minimax (Unbeatable) ---
  if (difficulty === Difficulty.HARD) {
    // Optimization: First move center if available
    if (squares[4] === TTTMark.EMPTY) return 4;

    let bestScore = -Infinity;
    let move = available[0];
    
    for (let i of available) {
      squares[i] = TTTMark.O;
      let score = minimax(squares, 0, false);
      squares[i] = TTTMark.EMPTY;
      if (score > bestScore) {
        bestScore = score;
        move = i;
      }
    }
    return move;
  }

  // --- MEDIUM: Win -> Block -> Random ---
  
  // 1. Try to Win
  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i];
    const s = [squares[a], squares[b], squares[c]];
    if (s.filter(x => x === TTTMark.O).length === 2 && s.filter(x => x === TTTMark.EMPTY).length === 1) {
      if (squares[a] === TTTMark.EMPTY) return a;
      if (squares[b] === TTTMark.EMPTY) return b;
      if (squares[c] === TTTMark.EMPTY) return c;
    }
  }

  // 2. Block Player
  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i];
    const s = [squares[a], squares[b], squares[c]];
    if (s.filter(x => x === TTTMark.X).length === 2 && s.filter(x => x === TTTMark.EMPTY).length === 1) {
      if (squares[a] === TTTMark.EMPTY) return a;
      if (squares[b] === TTTMark.EMPTY) return b;
      if (squares[c] === TTTMark.EMPTY) return c;
    }
  }

  // 3. Random available
  return available[Math.floor(Math.random() * available.length)];
};

const TicTacToe: React.FC<TicTacToeProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [board, setBoard] = useState<TTTMark[]>(Array(9).fill(TTTMark.EMPTY));
  const [isXNext, setIsXNext] = useState<boolean>(true);
  const [winner, setWinner] = useState<TTTMark | 'DRAW' | null>(null);

  // Reset effect
  useEffect(() => {
    setBoard(Array(9).fill(TTTMark.EMPTY));
    setIsXNext(true);
    setWinner(null);
  }, [resetSignal]);

  const handleMove = (i: number) => {
    const newBoard = [...board];
    const currentPlayerMark = isXNext ? TTTMark.X : TTTMark.O;
    newBoard[i] = currentPlayerMark;
    setBoard(newBoard);

    const result = checkWinner(newBoard);
    
    // Determine names for commentary
    let currentPlayerName = isXNext ? Player.ONE : Player.TWO;
    if (gameMode === GameMode.PVE && !isXNext) currentPlayerName = Player.AI;

    // Generate readable board state for AI
    const readableBoard = newBoard.map((c, idx) => c === TTTMark.EMPTY ? idx : c).join(',');
    const actionDescription = `${currentPlayerName} (${currentPlayerMark}) placed at position ${i}`;

    if (result) {
      setWinner(result);
      let winText = '';
      if (result === 'DRAW') winText = "It's a Draw!";
      else if (gameMode === GameMode.PVE && result === TTTMark.O) winText = "AI Wins!";
      else winText = `${currentPlayerName} Wins!`;

      onGameStateChange(readableBoard, `${actionDescription}. GAME OVER: ${winText}`);
      onGameOver(winText);
    } else {
      setIsXNext(!isXNext);
      onGameStateChange(readableBoard, actionDescription);
    }
  };

  const handleClick = (i: number) => {
    if (board[i] !== TTTMark.EMPTY || winner) return;
    // In PVE, if it's O's turn (AI), human cannot click
    if (gameMode === GameMode.PVE && !isXNext) return;
    
    handleMove(i);
  };

  // AI Turn Effect
  useEffect(() => {
    if (gameMode === GameMode.PVE && !isXNext && !winner) {
      const timer = setTimeout(() => {
        const bestMove = getBestMove(board, difficulty);
        if (bestMove !== undefined) {
          handleMove(bestMove);
        }
      }, 600); // Small delay for realism
      return () => clearTimeout(timer);
    }
  }, [isXNext, winner, gameMode, board]);

  const getStatusMessage = () => {
    if (winner) {
       if (winner === 'DRAW') return "Draw!";
       if (gameMode === GameMode.PVE && winner === TTTMark.O) return "AI Wins!";
       return `Winner: ${winner}`;
    }
    if (gameMode === GameMode.PVE && !isXNext) return "AI is thinking...";
    return `Turn: ${isXNext ? Player.ONE : (gameMode === GameMode.PVE ? Player.AI : Player.TWO)} (${isXNext ? 'X' : 'O'})`;
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="grid grid-cols-3 gap-4 bg-slate-800 p-4 rounded-xl shadow-2xl">
        {board.map((square, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            disabled={!!winner || square !== TTTMark.EMPTY || (gameMode === GameMode.PVE && !isXNext)}
            className={`
              w-20 h-20 sm:w-24 sm:h-24 text-4xl sm:text-5xl font-bold rounded-lg transition-all duration-300
              flex items-center justify-center shadow-inner
              ${square === TTTMark.EMPTY 
                ? 'bg-slate-700 hover:bg-slate-600 disabled:hover:bg-slate-700' 
                : square === TTTMark.X 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-fuchsia-600 text-white'}
              ${winner && square === TTTMark.EMPTY ? 'opacity-30' : ''}
            `}
          >
            {square}
          </button>
        ))}
      </div>
      
      <div className="text-xl font-semibold tracking-wide text-indigo-200 animate-fade-in">
        {getStatusMessage()}
      </div>
    </div>
  );
};

export default TicTacToe;