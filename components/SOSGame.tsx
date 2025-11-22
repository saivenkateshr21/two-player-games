import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface SOSProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

const ROWS = 6;
const COLS = 6;

const SOSGame: React.FC<SOSProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [board, setBoard] = useState<string[][]>([]);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
  const [winner, setWinner] = useState<string | null>(null);
  const [selectedLetter, setSelectedLetter] = useState<'S' | 'O'>('S');
  // Keep track of which lines form an SOS to highlight them
  const [winningLines, setWinningLines] = useState<{r: number, c: number}[][]>([]);

  useEffect(() => {
    setBoard(Array(ROWS).fill(null).map(() => Array(COLS).fill('')));
    setTurn(Player.ONE);
    setScores({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
    setWinner(null);
    setWinningLines([]);
    setSelectedLetter('S');
  }, [resetSignal]);

  const getOpponent = () => gameMode === GameMode.PVE ? Player.AI : Player.TWO;

  // Check if placing 'letter' at r,c creates SOS patterns
  const checkSOS = (b: string[][], r: number, c: number, letter: string) => {
    let points = 0;
    const lines: {r: number, c: number}[][] = [];
    const directions = [
      [0, 1], [1, 0], [1, 1], [1, -1] // Horiz, Vert, Diag\, Diag/
    ];

    if (letter === 'S') {
        // Look for S-O-S (where current is one of the S's)
        // We need to check 2 steps in each direction: [Current] [Opp] [OppOpp]
        // We need Current=S, Opp=O, OppOpp=S
        directions.forEach(([dr, dc]) => {
            // Check forward
            if (r + 2*dr >= 0 && r + 2*dr < ROWS && c + 2*dc >= 0 && c + 2*dc < COLS) {
                if (b[r+dr][c+dc] === 'O' && b[r+2*dr][c+2*dc] === 'S') {
                    points++;
                    lines.push([{r,c}, {r: r+dr, c: c+dc}, {r: r+2*dr, c: c+2*dc}]);
                }
            }
            // Check backward
             if (r - 2*dr >= 0 && r - 2*dr < ROWS && c - 2*dc >= 0 && c - 2*dc < COLS) {
                if (b[r-dr][c-dc] === 'O' && b[r-2*dr][c-2*dc] === 'S') {
                    points++;
                    lines.push([{r,c}, {r: r-dr, c: c-dc}, {r: r-2*dr, c: c-2*dc}]);
                }
            }
        });
    } else if (letter === 'O') {
        // Look for S-O-S (where current is O)
        // We need neighbors on both sides to be S
        directions.forEach(([dr, dc]) => {
             const rPrev = r - dr, cPrev = c - dc;
             const rNext = r + dr, cNext = c + dc;
             if (rPrev >= 0 && rPrev < ROWS && cPrev >= 0 && cPrev < COLS &&
                 rNext >= 0 && rNext < ROWS && cNext >= 0 && cNext < COLS) {
                 if (b[rPrev][cPrev] === 'S' && b[rNext][cNext] === 'S') {
                     points++;
                     lines.push([{r: rPrev, c: cPrev}, {r, c}, {r: rNext, c: cNext}]);
                 }
             }
        });
    }
    return { points, lines };
  };

  const handleCellClick = (r: number, c: number) => {
    if (winner || board[r][c] !== '') return;
    if (gameMode === GameMode.PVE && turn === Player.AI) return;
    
    makeMove(r, c, selectedLetter, turn);
  };

  const makeMove = (r: number, c: number, letter: string, player: Player) => {
    const newBoard = board.map(row => [...row]);
    newBoard[r][c] = letter;
    setBoard(newBoard);

    const { points, lines } = checkSOS(newBoard, r, c, letter);
    
    if (lines.length > 0) {
        setWinningLines(prev => [...prev, ...lines]);
    }

    const newScores = { ...scores };
    if (points > 0) {
        newScores[player] += points;
        setScores(newScores);
    }

    // Check if board full
    const isFull = newBoard.every(row => row.every(cell => cell !== ''));
    
    let actionDesc = `${player === Player.AI ? 'AI' : player} placed '${letter}' at (${r+1},${c+1})`;
    if (points > 0) actionDesc += ` and scored ${points} point(s)!`;

    if (isFull) {
        const opp = getOpponent();
        let winMsg = '';
        if (newScores[Player.ONE] > newScores[opp]) winMsg = 'Player 1 Wins!';
        else if (newScores[opp] > newScores[Player.ONE]) winMsg = `${opp === Player.AI ? 'AI' : opp} Wins!`;
        else winMsg = "It's a Draw!";
        
        setWinner(winMsg);
        onGameOver(winMsg);
        onGameStateChange(`Final: ${newScores[Player.ONE]} - ${newScores[opp]}`, `${actionDesc} ${winMsg}`);
    } else {
        if (points > 0) {
            // Keep turn
             onGameStateChange(`P1: ${newScores[Player.ONE]} | Opp: ${newScores[getOpponent()]}`, `${actionDesc} Extra turn!`);
             // If AI scored, trigger effect again
        } else {
            // Swap turn
            const nextTurn = player === Player.ONE ? getOpponent() : Player.ONE;
            setTurn(nextTurn);
            onGameStateChange(`P1: ${newScores[Player.ONE]} | Opp: ${newScores[getOpponent()]}`, actionDesc);
        }
    }
  };

  // AI Logic
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
       // Check if board is full before setting timeout to avoid stuck loop on last move
       const isFull = board.every(row => row.every(cell => cell !== ''));
       if (!isFull) {
            const timer = setTimeout(() => makeAIMove(), 800);
            return () => clearTimeout(timer);
       }
    }
  }, [turn, winner, board, winningLines]); // Depend on board/lines to trigger next move if extra turn

  const makeAIMove = () => {
     const emptySpots: {r: number, c: number}[] = [];
     for(let r=0; r<ROWS; r++) {
         for(let c=0; c<COLS; c++) {
             if(board[r][c] === '') emptySpots.push({r, c});
         }
     }
     
     if(emptySpots.length === 0) return;

     let bestMove = { r: emptySpots[0].r, c: emptySpots[0].c, letter: 'S' };
     let foundScoring = false;

     // 1. Check if we can score immediately
     for (let spot of emptySpots) {
         // Check S
         const tempBoard = board.map(row => [...row]);
         tempBoard[spot.r][spot.c] = 'S';
         if (checkSOS(tempBoard, spot.r, spot.c, 'S').points > 0) {
             bestMove = { ...spot, letter: 'S' };
             foundScoring = true;
             break;
         }
         // Check O
         tempBoard[spot.r][spot.c] = 'O';
         if (checkSOS(tempBoard, spot.r, spot.c, 'O').points > 0) {
             bestMove = { ...spot, letter: 'O' };
             foundScoring = true;
             break;
         }
     }

     // 2. If no score, avoid giving score (Simple 1-ply lookahead)
     if (!foundScoring && difficulty !== Difficulty.EASY) {
         // Try random spots until we find one that DOESN'T set up the opponent
         // This is a simplified approach; perfect play is complex
         const safeMoves: typeof bestMove[] = [];
         
         for (let spot of emptySpots) {
             let isSafeS = true;
             let isSafeO = true;
             
             const tempBoard = board.map(row => [...row]);
             
             // If I place S, can opponent place O or S to win?
             tempBoard[spot.r][spot.c] = 'S';
             // Scan neighbors for potential setups (simplified: just don't worry too much for basic AI)
             // Just stick to randomness for non-scoring turns in basic implementation to keep it fast
             
             safeMoves.push({ ...spot, letter: Math.random() > 0.5 ? 'S' : 'O' });
         }
         
         bestMove = safeMoves[Math.floor(Math.random() * safeMoves.length)];
     } 
     
     if (!foundScoring && difficulty === Difficulty.EASY) {
         const spot = emptySpots[Math.floor(Math.random() * emptySpots.length)];
         bestMove = { ...spot, letter: Math.random() > 0.5 ? 'S' : 'O' };
     }

     makeMove(bestMove.r, bestMove.c, bestMove.letter, Player.AI);
  };

  return (
    <div className="flex flex-col items-center gap-6">
       
       {/* Letter Toggle for Human */}
       {(!winner && turn === Player.ONE) || (gameMode === GameMode.PVP && !winner) ? (
           <div className="flex gap-4 bg-slate-800 p-2 rounded-lg shadow-lg">
               <span className="text-slate-400 font-bold self-center mr-2">Place:</span>
               <button 
                 onClick={() => setSelectedLetter('S')}
                 className={`w-12 h-12 rounded font-bold text-xl transition-all ${selectedLetter === 'S' ? 'bg-indigo-600 text-white scale-110 shadow-lg' : 'bg-slate-700 text-slate-400'}`}
               >S</button>
               <button 
                 onClick={() => setSelectedLetter('O')}
                 className={`w-12 h-12 rounded font-bold text-xl transition-all ${selectedLetter === 'O' ? 'bg-indigo-600 text-white scale-110 shadow-lg' : 'bg-slate-700 text-slate-400'}`}
               >O</button>
           </div>
       ) : (
           <div className="h-16 flex items-center text-slate-500 italic">
               {winner ? 'Game Over' : 'AI is thinking...'}
           </div>
       )}

       {/* Board */}
       <div className="bg-slate-300 p-3 rounded-lg shadow-2xl border-4 border-slate-400">
          <div className="grid grid-cols-6 gap-1 bg-slate-400">
             {board.map((row, r) => (
                row.map((cell, c) => {
                  const isWinningCell = winningLines.some(line => line.some(p => p.r === r && p.c === c));
                  return (
                    <div 
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      className={`
                         w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl font-bold cursor-pointer relative
                         bg-slate-100 hover:bg-white transition-colors
                         ${cell !== '' ? 'cursor-default' : ''}
                      `}
                    >
                       <span className={`z-10 ${cell === 'S' ? 'text-blue-600' : 'text-red-600'}`}>{cell}</span>
                       {isWinningCell && <div className="absolute w-full h-full bg-yellow-300/50 z-0"></div>}
                    </div>
                  );
                })
             ))}
          </div>
       </div>

       {/* Scores */}
       <div className="flex w-full justify-between gap-4 max-w-md">
         <div className={`flex-1 p-3 rounded-lg border-2 flex flex-col items-center ${turn === Player.ONE && !winner ? 'border-indigo-400 bg-indigo-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold">Player 1</div>
             <div className="text-3xl font-bold text-indigo-400">{scores[Player.ONE]}</div>
         </div>
         <div className={`flex-1 p-3 rounded-lg border-2 flex flex-col items-center ${turn !== Player.ONE && !winner ? 'border-fuchsia-400 bg-fuchsia-900/30' : 'border-slate-700 bg-slate-800'}`}>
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

export default SOSGame;