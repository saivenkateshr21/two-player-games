import React, { useState, useEffect, useRef } from 'react';
import { Player, GameMode, Difficulty } from '../types';
import Button from './Button';

interface MemoryDuelProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  onGameStateChange: (state: string, lastAction: string) => void;
  onGameOver: (winner: string) => void;
  resetSignal: number;
  onRestart: () => void;
}

const EMOJIS = ['🚀', '🍕', '🦖', '💎', '🎸', '🌵', '👻', '🔥'];

interface Card {
  id: number;
  emoji: string;
  isFlipped: boolean;
  isMatched: boolean;
}

const MemoryDuel: React.FC<MemoryDuelProps> = ({ 
  gameMode, 
  difficulty, 
  onGameStateChange, 
  onGameOver, 
  resetSignal,
  onRestart 
}) => {
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [turn, setTurn] = useState<Player>(Player.ONE);
  const [scores, setScores] = useState<{ [key in Player]: number }>({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
  const [winner, setWinner] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  
  // AI Memory: maps card index to emoji
  const aiMemory = useRef<Map<number, string>>(new Map());

  const getOpponent = () => gameMode === GameMode.PVE ? Player.AI : Player.TWO;

  useEffect(() => {
    // Init Game
    const deck = [...EMOJIS, ...EMOJIS]
      .sort(() => Math.random() - 0.5)
      .map((emoji, id) => ({ id, emoji, isFlipped: false, isMatched: false }));
    
    setCards(deck);
    setFlippedIndices([]);
    setTurn(Player.ONE);
    setScores({ [Player.ONE]: 0, [Player.TWO]: 0, [Player.AI]: 0, [Player.NONE]: 0 });
    setWinner(null);
    setIsProcessing(false);
    aiMemory.current.clear();
  }, [resetSignal]);

  const handleCardClick = (index: number) => {
    if (winner || isProcessing || cards[index].isFlipped || cards[index].isMatched) return;
    if (gameMode === GameMode.PVE && turn === Player.AI) return;

    revealCard(index);
  };

  const revealCard = (index: number) => {
    // Add to AI memory
    const memoryChance = difficulty === Difficulty.HARD ? 1.0 : difficulty === Difficulty.MEDIUM ? 0.6 : 0.2;
    if (Math.random() < memoryChance) {
        aiMemory.current.set(index, cards[index].emoji);
    }

    const newCards = [...cards];
    newCards[index].isFlipped = true;
    setCards(newCards);

    const newFlipped = [...flippedIndices, index];
    setFlippedIndices(newFlipped);

    const playerName = turn === Player.AI ? 'AI' : turn;

    if (newFlipped.length === 2) {
      setIsProcessing(true);
      const [firstIdx, secondIdx] = newFlipped;
      const isMatch = newCards[firstIdx].emoji === newCards[secondIdx].emoji;
      
      const moveDesc = `${playerName} revealed ${newCards[firstIdx].emoji} and ${newCards[secondIdx].emoji}`;
      onGameStateChange(`P1: ${scores[Player.ONE]}, Opp: ${scores[getOpponent()]}`, `${moveDesc}. Checking match...`);

      setTimeout(() => {
        processMatch(isMatch, firstIdx, secondIdx, playerName);
      }, 1000);
    } else {
        // First card flipped
        onGameStateChange(`P1: ${scores[Player.ONE]}, Opp: ${scores[getOpponent()]}`, `${playerName} flipped a card.`);
    }
  };

  const processMatch = (isMatch: boolean, idx1: number, idx2: number, player: Player) => {
    const newCards = [...cards];
    
    if (isMatch) {
      newCards[idx1].isMatched = true;
      newCards[idx2].isMatched = true;
      setCards(newCards);
      
      const newScores = { ...scores, [player]: scores[player] + 1 };
      setScores(newScores);
      setFlippedIndices([]);
      setIsProcessing(false);

      // Check Game Over
      if (newCards.every(c => c.isMatched)) {
        let winMsg = '';
        const opp = getOpponent();
        if (newScores[Player.ONE] > newScores[opp]) winMsg = 'Player 1 Wins!';
        else if (newScores[opp] > newScores[Player.ONE]) winMsg = `${opp === Player.AI ? 'AI' : 'Player 2'} Wins!`;
        else winMsg = "It's a Draw!";
        setWinner(winMsg);
        onGameOver(winMsg);
        onGameStateChange(`Game Over`, `All pairs found! ${winMsg}`);
      } else {
        // Same player turn
        onGameStateChange(`P1: ${scores[Player.ONE]}, Opp: ${scores[getOpponent()]}`, `Match found! ${player} goes again.`);
        // If AI, trigger next move effect
      }

    } else {
      // No Match
      newCards[idx1].isFlipped = false;
      newCards[idx2].isFlipped = false;
      setCards(newCards);
      setFlippedIndices([]);
      
      const nextTurn = player === Player.ONE ? getOpponent() : Player.ONE;
      setTurn(nextTurn);
      setIsProcessing(false);
      onGameStateChange(`P1: ${scores[Player.ONE]}, Opp: ${scores[getOpponent()]}`, `No match. Turn passed to ${nextTurn === Player.AI ? 'AI' : nextTurn}.`);
    }
  };

  // AI Logic
  useEffect(() => {
    if (gameMode === GameMode.PVE && turn === Player.AI && !winner && !isProcessing && flippedIndices.length < 2) {
      const delay = flippedIndices.length === 0 ? 1000 : 1200; // 1st move delay vs 2nd move delay
      const timer = setTimeout(() => {
        makeAIMove();
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [turn, flippedIndices, winner, isProcessing]);

  const makeAIMove = () => {
    // 1. Check if we can make a match from memory
    // We need to find two indices in memory that have same emoji and are NOT matched
    const availableIndices = cards.map((c, i) => (!c.isMatched && !c.isFlipped) ? i : -1).filter(i => i !== -1);
    
    if (availableIndices.length === 0) return;

    let pick = -1;

    // If this is the SECOND card flip of the turn
    if (flippedIndices.length === 1) {
      const firstIdx = flippedIndices[0];
      const firstEmoji = cards[firstIdx].emoji;
      
      // Do we know where the pair is?
      // Look in memory for the same emoji at a different index
      for (let [memIdx, memEmoji] of aiMemory.current.entries()) {
          if (memEmoji === firstEmoji && memIdx !== firstIdx && !cards[memIdx].isMatched) {
              pick = memIdx;
              break;
          }
      }
    } 
    // If this is the FIRST card flip
    else {
        // Check memory for any known pairs we haven't matched yet
        const emojiLocs: Record<string, number[]> = {};
        for (let [memIdx, memEmoji] of aiMemory.current.entries()) {
            if (cards[memIdx].isMatched) continue;
            if (!emojiLocs[memEmoji]) emojiLocs[memEmoji] = [];
            emojiLocs[memEmoji].push(memIdx);
        }
        
        for (let emoji in emojiLocs) {
            if (emojiLocs[emoji].length >= 2) {
                pick = emojiLocs[emoji][0]; // Pick the first of the pair
                break;
            }
        }
    }

    // If no smart move, pick random
    if (pick === -1) {
        // Ensure we don't pick the card we just flipped if simple random
        const validRandoms = availableIndices.filter(i => !flippedIndices.includes(i));
        pick = validRandoms[Math.floor(Math.random() * validRandoms.length)];
    }

    revealCard(pick);
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-lg">
      <div className="grid grid-cols-4 gap-3 sm:gap-4 w-full">
        {cards.map((card, i) => (
          <button
            key={i}
            onClick={() => handleCardClick(i)}
            className={`
              aspect-square rounded-xl text-3xl sm:text-4xl flex items-center justify-center shadow-lg transition-all duration-500 transform style-preserve-3d
              ${card.isFlipped || card.isMatched ? 'bg-slate-100 rotate-y-180' : 'bg-indigo-600 hover:bg-indigo-500'}
              ${card.isMatched ? 'opacity-50 ring-4 ring-green-400' : ''}
            `}
          >
             {(card.isFlipped || card.isMatched) ? card.emoji : '❓'}
          </button>
        ))}
      </div>

       {/* Scoreboard */}
       <div className="flex w-full justify-between gap-4">
         <div className={`flex-1 p-3 rounded-lg border-2 transition-colors duration-300 ${turn === Player.ONE && !winner ? 'border-indigo-400 bg-indigo-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold">Player 1</div>
             <div className="text-3xl font-bold text-indigo-400">{scores[Player.ONE]}</div>
         </div>
         <div className={`flex-1 p-3 rounded-lg border-2 transition-colors duration-300 ${turn !== Player.ONE && !winner ? 'border-fuchsia-400 bg-fuchsia-900/30' : 'border-slate-700 bg-slate-800'}`}>
             <div className="text-xs text-slate-400 uppercase font-bold">{gameMode === GameMode.PVE ? 'AI' : 'Player 2'}</div>
             <div className="text-3xl font-bold text-fuchsia-400">{scores[getOpponent()]}</div>
         </div>
      </div>
      
      <div className="min-h-[3rem] flex items-center justify-center mt-4">
         {winner ? (
            <div className="flex flex-col items-center gap-3 animate-fade-in">
                <div className="text-xl font-bold text-emerald-400">{winner}</div>
                <Button onClick={onRestart} variant="primary" className="flex items-center gap-2">
                  <span>Play Again</span>
                  <span>🔄</span>
                </Button>
            </div>
         ) : (
            <div className="text-xl font-semibold tracking-wide text-indigo-200">
               {isProcessing ? 'Checking...' : `${turn === Player.ONE ? 'Player 1' : (gameMode === GameMode.PVE ? 'AI' : 'Player 2')}'s Turn`}
            </div>
         )}
      </div>
    </div>
  );
};

export default MemoryDuel;