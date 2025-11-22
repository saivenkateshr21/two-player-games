import React, { useState, useEffect } from 'react';
import { Player, GameMode, Difficulty } from '../types';

interface MancalaProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
}

// Indices:
// 0-5: P1 Pits
// 6: P1 Store
// 7-12: P2 Pits (Top row, right to left visually)
// 13: P2 Store
const P1_STORE = 6;
const P2_STORE = 13;
const TOTAL_PITS = 14;

const Mancala: React.FC<MancalaProps> = ({ gameMode, difficulty, onGameStateChange, onGameOver, resetSignal }) => {
  const [board, setBoard] = useState<number[]>(Array(14).fill(4));
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [winner, setWinner] = useState<string | null>(null);
  const [lastSownIndex, setLastSownIndex] = useState<number | null>(null);

  useEffect(() => {
    // Initialize: 4 stones per pit, 0 in stores
    const initialBoard = Array(14).fill(4);
    initialBoard[P1_STORE] = 0;
    initialBoard[P2_STORE] = 0;
    setBoard(initialBoard);
    setTurn(Player.ONE);
    setWinner(null);
    setLastSownIndex(null);
  }, [resetSignal]);

  const getOpponent = () => gameMode === GameMode.PVE ? Player.AI : Player.TWO;

  const isGameOver = (b: number[]) => {
    const p1Empty = b.slice(0, 6).every(n => n === 0);
    const p2Empty = b.slice(7, 13).every(n => n === 0);
    return p1Empty || p2Empty;
  };

  const handleEndGame = (b: number[], lastPlayer: Player, lastAction: string) => {
    // Capture remaining
    const finalBoard = [...b];
    const p1Rem = finalBoard.slice(0, 6).reduce((a, c) => a + c, 0);
    const p2Rem = finalBoard.slice(7, 13).reduce((a, c) => a + c, 0);
    
    // Empty pits
    for(let i=0; i<6; i++) finalBoard[i] = 0;
    for(let i=7; i<13; i++) finalBoard[i] = 0;

    finalBoard[P1_STORE] += p1Rem;
    finalBoard[P2_STORE] += p2Rem;
    setBoard(finalBoard);

    const p1Score = finalBoard[P1_STORE];
    const p2Score = finalBoard[P2_STORE];
    
    let winMsg = '';
    if (p1Score > p2Score) winMsg = "Player 1 Wins!";
    else if (p2Score > p1Score) winMsg = `${gameMode === GameMode.PVE ? 'AI' : 'Player 2'} Wins!`;
    else winMsg = "It's a Draw!";

    setWinner(winMsg);
    onGameOver(winMsg);
    onGameStateChange(
        `Final: P1(${p1Score}) - Opp(${p2Score})`, 
        `${lastAction}. Game Over. ${winMsg}`
    );
  };

  const handlePitClick = (index: number) => {
    if (winner) return;
    if (turn === Player.ONE && (index < 0 || index > 5)) return; // P1 can only click 0-5
    if (turn !== Player.ONE && (index < 7 || index > 12)) return; // P2 only 7-12
    
    // AI block
    if (gameMode === GameMode.PVE && turn === Player.AI) return;

    if (board[index] === 0) return; // Cannot move empty pit

    executeMove(index, turn);
  };

  const executeMove = (startIndex: number, player: Player) => {
    const newBoard = [...board];
    let stones = newBoard[startIndex];
    newBoard[startIndex] = 0;

    let currentIndex = startIndex;
    const myStore = player === Player.ONE ? P1_STORE : P2_STORE;
    const oppStore = player === Player.ONE ? P2_STORE : P1_STORE;

    while (stones > 0) {
      currentIndex = (currentIndex + 1) % TOTAL_PITS;
      if (currentIndex === oppStore) continue; // Skip opponent store
      newBoard[currentIndex]++;
      stones--;
    }

    setLastSownIndex(currentIndex);
    
    let nextTurn = player === Player.ONE ? getOpponent() : Player.ONE;
    let actionText = `${player === Player.AI ? 'AI' : player} sowed from pit.`;
    let extraTurn = false;

    // Rule: Land in own store -> Extra Turn
    if (currentIndex === myStore) {
      nextTurn = player;
      extraTurn = true;
      actionText += " Landed in store! Extra turn.";
    } 
    // Rule: Land in empty pit on own side -> Capture
    else {
      const isMySide = player === Player.ONE ? (currentIndex >= 0 && currentIndex <= 5) : (currentIndex >= 7 && currentIndex <= 12);
      if (isMySide && newBoard[currentIndex] === 1) {
        const oppositeIndex = 12 - currentIndex;
        if (newBoard[oppositeIndex] > 0) {
             const captured = newBoard[oppositeIndex] + 1; // +1 is the one we just placed
             newBoard[currentIndex] = 0;
             newBoard[oppositeIndex] = 0;
             newBoard[myStore] += captured;
             actionText += ` Captured ${captured} stones!`;
        }
      }
    }

    setBoard(newBoard);

    if (isGameOver(newBoard)) {
        handleEndGame(newBoard, player, actionText);
    } else {
        setTurn(nextTurn);
        const stateDesc = `P1: ${newBoard[P1_STORE]} | Opp: ${newBoard[P2_STORE]}`;
        onGameStateChange(stateDesc, actionText);
    }
  };

  // --- AI ---
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner) {
      const timer = setTimeout(() => {
        makeAIMove();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [turn, winner, board]);

  const makeAIMove = () => {
    // AI controls pits 7-12
    const validMoves = [7, 8, 9, 10, 11, 12].filter(i => board[i] > 0);
    
    if (validMoves.length === 0) return; // Should be handled by game over, but safe guard

    let bestMove = validMoves[0];
    
    if (difficulty === Difficulty.EASY) {
        bestMove = validMoves[Math.floor(Math.random() * validMoves.length)];
    } else {
        // Medium/Hard Heuristic: Prioritize Extra Turns, then Captures, then Max Stones
        let bestScore = -Infinity;
        
        for (let move of validMoves) {
            // Simulate logic locally to score
            let score = 0;
            let tempBoard = [...board];
            let stones = tempBoard[move];
            tempBoard[move] = 0;
            let curr = move;
            while(stones > 0) {
                curr = (curr + 1) % 14;
                if (curr === P1_STORE) continue;
                tempBoard[curr]++;
                stones--;
            }

            // Score: Extra Turn
            if (curr === P2_STORE) score += 50;

            // Score: Capture
            if (curr >= 7 && curr <= 12 && tempBoard[curr] === 1) {
                const oppIdx = 12 - curr;
                if (tempBoard[oppIdx] > 0) {
                    score += (tempBoard[oppIdx] + 1) * 10;
                }
            }
            
            // Score: Just getting stones in store
            score += (tempBoard[P2_STORE] - board[P2_STORE]);

            // Difficulty variation: add random noise for Medium
            if (difficulty === Difficulty.MEDIUM) score += Math.random() * 20;

            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
    }
    
    executeMove(bestMove, Player.AI);
  };

  // Visual Helper for Stones
  const renderStones = (count: number) => {
      return (
          <div className="flex flex-wrap justify-center items-center w-full h-full p-1 gap-1 overflow-hidden">
              {Array.from({length: Math.min(count, 15)}).map((_, i) => (
                  <div key={i} className="w-2 h-2 sm:w-3 sm:h-3 bg-slate-200 rounded-full shadow-sm"></div>
              ))}
              {count > 15 && <span className="text-xs font-bold text-white">+{count-15}</span>}
          </div>
      );
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full">
        {/* Board Container */}
        <div className="bg-[#5d4037] p-4 sm:p-6 rounded-3xl shadow-2xl border-4 border-[#3e2723] relative w-full max-w-3xl">
            <div className="flex justify-between items-center gap-2 sm:gap-4">
                
                {/* P2 Store (Left) */}
                <div className="w-16 sm:w-24 h-32 sm:h-48 bg-[#3e2723] rounded-full shadow-inner flex flex-col items-center justify-center border-2 border-[#8d6e63]">
                    <span className="text-2xl sm:text-4xl font-bold text-[#d7ccc8]">{board[P2_STORE]}</span>
                    <span className="text-[10px] uppercase text-[#a1887f] mt-2">{gameMode === GameMode.PVE ? 'AI' : 'P2'}</span>
                </div>

                {/* Pits Container */}
                <div className="flex flex-col gap-2 sm:gap-4 flex-1">
                    
                    {/* Top Row (P2) - Indices 12 down to 7 */}
                    <div className="flex justify-between gap-1 sm:gap-2">
                        {[12, 11, 10, 9, 8, 7].map(i => (
                            <button 
                                key={i}
                                onClick={() => handlePitClick(i)}
                                disabled={board[i] === 0 || (turn === Player.ONE)}
                                className={`
                                    flex-1 aspect-square rounded-full flex flex-col items-center justify-center relative
                                    transition-all duration-200 border-2
                                    ${lastSownIndex === i ? 'ring-4 ring-yellow-400/50' : ''}
                                    ${turn !== Player.ONE && !winner && board[i] > 0 
                                        ? 'bg-[#4e342e] hover:bg-[#5d4037] cursor-pointer border-[#a1887f] shadow-lg transform hover:scale-105' 
                                        : 'bg-[#3e2723] border-transparent opacity-80'}
                                `}
                            >
                                {renderStones(board[i])}
                                <span className="absolute -top-6 text-xs text-[#d7ccc8] font-mono">{board[i]}</span>
                            </button>
                        ))}
                    </div>

                    {/* Bottom Row (P1) - Indices 0 to 5 */}
                    <div className="flex justify-between gap-1 sm:gap-2">
                         {[0, 1, 2, 3, 4, 5].map(i => (
                             <button 
                                key={i}
                                onClick={() => handlePitClick(i)}
                                disabled={board[i] === 0 || (turn !== Player.ONE)}
                                className={`
                                    flex-1 aspect-square rounded-full flex flex-col items-center justify-center relative
                                    transition-all duration-200 border-2
                                    ${lastSownIndex === i ? 'ring-4 ring-yellow-400/50' : ''}
                                    ${turn === Player.ONE && !winner && board[i] > 0 
                                        ? 'bg-[#4e342e] hover:bg-[#5d4037] cursor-pointer border-[#a1887f] shadow-lg transform hover:scale-105' 
                                        : 'bg-[#3e2723] border-transparent opacity-80'}
                                `}
                             >
                                 {renderStones(board[i])}
                                 <span className="absolute -bottom-6 text-xs text-[#d7ccc8] font-mono">{board[i]}</span>
                             </button>
                        ))}
                    </div>

                </div>

                {/* P1 Store (Right) */}
                <div className="w-16 sm:w-24 h-32 sm:h-48 bg-[#3e2723] rounded-full shadow-inner flex flex-col items-center justify-center border-2 border-[#8d6e63]">
                    <span className="text-2xl sm:text-4xl font-bold text-[#d7ccc8]">{board[P1_STORE]}</span>
                    <span className="text-[10px] uppercase text-[#a1887f] mt-2">P1</span>
                </div>

            </div>
            
            {/* Turn Arrow Indicator */}
            {!winner && (
                <div className={`absolute left-1/2 transform -translate-x-1/2 transition-all duration-500 text-4xl text-[#ffecb3] opacity-50
                    ${turn === Player.ONE ? 'bottom-2 rotate-90' : 'top-2 -rotate-90'}
                `}>
                    ➤
                </div>
            )}
        </div>

        {/* Status */}
        <div className="text-xl font-semibold tracking-wide text-orange-200 animate-fade-in">
             {winner ? winner : `${turn === Player.ONE ? 'Player 1' : (gameMode === GameMode.PVE ? 'AI' : 'Player 2')}'s Turn`}
        </div>
    </div>
  );
};

export default Mancala;