
import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface BattleshipProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const SIZE = 8;
const SHIPS = [
  { name: 'Carrier', len: 5 },
  { name: 'Battleship', len: 4 },
  { name: 'Cruiser', len: 3 },
  { name: 'Destroyer', len: 2 }
];

type CellState = 'EMPTY' | 'SHIP' | 'HIT' | 'MISS';

const Battleship: React.FC<BattleshipProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [p1Board, setP1Board] = useState<CellState[][]>([]);
  const [p2Board, setP2Board] = useState<CellState[][]>([]); 
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [winner, setWinner] = useState<string | null>(null);

  useEffect(() => {
    initializeGame();
  }, [resetSignal]);

  const createEmptyBoard = () => Array(SIZE).fill(null).map(() => Array(SIZE).fill('EMPTY'));

  const placeShipsRandomly = (board: CellState[][]) => {
    const newBoard = board.map(row => [...row]);
    SHIPS.forEach(ship => {
      let placed = false;
      while (!placed) {
        const vertical = Math.random() > 0.5;
        const r = Math.floor(Math.random() * SIZE);
        const c = Math.floor(Math.random() * SIZE);
        
        if (canPlace(newBoard, r, c, ship.len, vertical)) {
          place(newBoard, r, c, ship.len, vertical);
          placed = true;
        }
      }
    });
    return newBoard;
  };

  const canPlace = (b: CellState[][], r: number, c: number, len: number, vert: boolean) => {
    for (let i = 0; i < len; i++) {
      const nr = r + (vert ? i : 0);
      const nc = c + (vert ? 0 : i);
      if (nr >= SIZE || nc >= SIZE || b[nr][nc] !== 'EMPTY') return false;
    }
    return true;
  };

  const place = (b: CellState[][], r: number, c: number, len: number, vert: boolean) => {
    for (let i = 0; i < len; i++) {
      const nr = r + (vert ? i : 0);
      const nc = c + (vert ? 0 : i);
      b[nr][nc] = 'SHIP';
    }
  };

  const initializeGame = () => {
    setP1Board(placeShipsRandomly(createEmptyBoard()));
    setP2Board(placeShipsRandomly(createEmptyBoard()));
    setTurn(Player.ONE);
    setWinner(null);
  };

  const handleCellClick = (r: number, c: number) => {
    if (winner) return;
    if (gameMode === GameMode.PVE && turn === Player.AI) return;

    if (turn === Player.ONE) {
      attack(r, c, p2Board, setP2Board, Player.ONE);
    } else if (gameMode === GameMode.PVP) {
      attack(r, c, p1Board, setP1Board, Player.TWO);
    }
  };

  const attack = (r: number, c: number, targetBoard: CellState[][], setTarget: React.Dispatch<React.SetStateAction<CellState[][]>>, attacker: Player) => {
    if (targetBoard[r][c] === 'HIT' || targetBoard[r][c] === 'MISS') return;

    const newBoard = targetBoard.map(row => [...row]);
    const hit = newBoard[r][c] === 'SHIP';
    newBoard[r][c] = hit ? 'HIT' : 'MISS';
    setTarget(newBoard);

    let actionDesc = `${attacker === Player.AI ? 'AI' : attacker} fired at ${String.fromCharCode(65+c)}${r+1}`;
    actionDesc += hit ? " and HIT!" : " and Missed.";

    const shipsRemaining = newBoard.some(row => row.some(cell => cell === 'SHIP'));

    if (!shipsRemaining) {
      const winMsg = `${attacker === Player.AI ? 'AI' : attacker} Wins!`;
      setWinner(winMsg);
      onGameOver(winMsg);
      onGameStateChange(`Game Over`, `${actionDesc} ${winMsg}`);
    } else {
      const nextTurn = attacker === Player.ONE ? (gameMode === GameMode.PVE ? Player.AI : Player.TWO) : Player.ONE;
      setTurn(nextTurn);
      onGameStateChange(`${attacker} attacked.`, actionDesc);
    }
  };

  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
      const timer = setTimeout(() => makeAIMove(), 800);
      return () => clearTimeout(timer);
    }
  }, [turn, winner]);

  const makeAIMove = () => {
    const validMoves: {r: number, c: number}[] = [];
    p1Board.forEach((row, r) => row.forEach((cell, c) => {
      if (cell !== 'HIT' && cell !== 'MISS') validMoves.push({r, c});
    }));

    if (validMoves.length === 0) return;

    let move = validMoves[Math.floor(Math.random() * validMoves.length)];
    
    if (difficulty !== Difficulty.EASY) {
        const hits: {r: number, c: number}[] = [];
        for(let r=0; r<SIZE; r++) for(let c=0; c<SIZE; c++) if(p1Board[r][c] === 'HIT') hits.push({r,c});
        
        const neighbors: {r: number, c: number}[] = [];
        hits.forEach(h => {
             [[0,1],[0,-1],[1,0],[-1,0]].forEach(([dr, dc]) => {
                 const nr = h.r + dr, nc = h.c + dc;
                 if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && (p1Board[nr][nc] === 'EMPTY' || p1Board[nr][nc] === 'SHIP')) {
                     neighbors.push({r: nr, c: nc});
                 }
             });
        });

        if (neighbors.length > 0) {
            move = neighbors[Math.floor(Math.random() * neighbors.length)];
        }
    }

    attack(move.r, move.c, p1Board, setP1Board, Player.AI);
  };

  const renderBoard = (boardData: CellState[][], isOwner: boolean, player: Player) => {
    const isHidden = !isOwner && winner === null;
    return (
      <div className="flex flex-col items-center">
        <div className="text-xs font-bold text-slate-400 mb-1">{player === Player.ONE ? 'Player 1 Fleet' : (gameMode === GameMode.PVE ? 'AI Fleet' : 'Player 2 Fleet')}</div>
        <div className="grid grid-cols-8 gap-0.5 bg-slate-700 border border-slate-500">
          {boardData.map((row, r) => row.map((cell, c) => {
            let bg = 'bg-slate-800';
            let content = '';
            if (cell === 'MISS') { bg = 'bg-slate-500'; content = '•'; }
            else if (cell === 'HIT') { bg = 'bg-red-900'; content = 'X'; }
            else if (cell === 'SHIP') { bg = isHidden ? 'bg-slate-800' : 'bg-slate-500/50'; }
            
            const isClickable = !isOwner && !winner && (gameMode === GameMode.PVP || turn === Player.ONE) && cell !== 'HIT' && cell !== 'MISS';
            
            return (
              <div key={`${r}-${c}`} onClick={() => isClickable ? handleCellClick(r, c) : undefined}
                className={`w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center text-xs ${bg} ${isClickable ? 'cursor-crosshair hover:bg-indigo-900/50' : ''}`}
              >
                {content}
              </div>
            );
          }))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center gap-6">
       <div className="flex gap-4 sm:gap-8">
          <div className={turn === Player.ONE ? 'ring-2 ring-indigo-500 p-1 rounded' : 'opacity-75'}>
             {renderBoard(p2Board, false, gameMode === GameMode.PVE ? Player.AI : Player.TWO)}
          </div>
          <div className={turn !== Player.ONE ? 'ring-2 ring-fuchsia-500 p-1 rounded' : 'opacity-75'}>
             {renderBoard(p1Board, true, Player.ONE)}
          </div>
       </div>
       <div className="text-xl font-semibold text-indigo-200">{winner ? winner : `${turn === Player.ONE ? 'Player 1' : (gameMode === GameMode.PVE ? 'AI' : 'Player 2')} firing!`}</div>
    </div>
  );
};

export default Battleship;
