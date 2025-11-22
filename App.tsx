
import React, { useState, useRef } from 'react';
import { GameType, GameMode, Difficulty } from './types';
import TicTacToe from './components/TicTacToe';
import ConnectFour from './components/ConnectFour';
import RockPaperScissors from './components/RockPaperScissors';
import DotsAndBoxes from './components/DotsAndBoxes';
import MemoryDuel from './components/MemoryDuel';
import Gomoku from './components/Gomoku';
import Mancala from './components/Mancala';
import Reversi from './components/Reversi';
import PigGame from './components/PigGame';
import Checkers from './components/Checkers';
import SOSGame from './components/SOSGame';
import Battleship from './components/Battleship';
import MathDuel from './components/MathDuel';
import WordBuilder from './components/WordBuilder';
import GuessNumber from './components/GuessNumber';
import ReactionRace from './components/ReactionRace';
import SequenceMaster from './components/SequenceMaster';
import CoinFlip from './components/CoinFlip';
import AICommentary from './components/AICommentary';
import MoveHistory from './components/MoveHistory';
import Button from './components/Button';
import { getGameCommentary } from './services/geminiService';

const GAME_GUIDES: Record<GameType, string> = {
  [GameType.TIC_TAC_TOE]: "Get 3 of your marks (X or O) in a row, column, or diagonal to win. Block your opponent from doing the same!",
  [GameType.CONNECT_FOUR]: "Drop discs into the grid. The first player to align 4 discs of their color horizontally, vertically, or diagonally wins.",
  [GameType.RPS]: "The classic hand game. Rock crushes Scissors, Scissors cuts Paper, and Paper covers Rock.",
  [GameType.DOTS_AND_BOXES]: "Take turns connecting adjacent dots with lines. If you complete a square, you score a point and get an extra turn. The player with the most boxes wins.",
  [GameType.MEMORY_DUEL]: "Flip cards to find matching pairs. If you find a match, you score a point and go again. Remember card locations to win!",
  [GameType.GOMOKU]: "Five in a Row. Place stones on the grid intersections. The first player to get an unbroken line of 5 stones wins.",
  [GameType.MANCALA]: "Sow stones counter-clockwise. Land in your store to score and get an extra turn. Capture opponent stones by landing in an empty pit on your side.",
  [GameType.REVERSI]: "Place pieces to sandwich your opponent's pieces between yours. Sandwiched pieces flip to your color. The player with the most pieces wins.",
  [GameType.PIG_GAME]: "Push your luck! Roll the die to accumulate points in your turn pool. 'Hold' to bank them. If you roll a 1, you lose all unbanked points for that turn. First to 100 wins.",
  [GameType.CHECKERS]: "Move diagonally forward on dark squares. Jump over opponent pieces to capture them. Reach the opposite side to become a King. Capture all opponent pieces to win.",
  [GameType.SOS]: "Place 'S' or 'O' on the grid. If you form the sequence 'S-O-S', you score a point and get an extra turn. The player with the most SOS sequences wins.",
  [GameType.BATTLESHIP]: "Tactical warfare. Guess coordinates to fire at the enemy's hidden fleet. The first player to sink all enemy ships wins.",
  [GameType.MATH_DUEL]: "Speed arithmetic! Solve the math problem faster than your opponent. The first player to reach 5 correct answers wins.",
  [GameType.WORD_BUILDER]: "Take turns adding a letter to a word fragment. Avoid completing a valid word unless you have no choice. Challenge if you think the previous player made a word or stuck.",
  [GameType.GUESS_NUMBER]: "One player sets a secret code (00-99). The other guesses. Feedback is given as 'Too High' or 'Too Low'. Try to guess in the fewest tries.",
  [GameType.REACTION_RACE]: "Test your reflexes! Wait for the screen to turn GREEN, then tap your button immediately. False starts are penalized.",
  [GameType.SEQUENCE_MASTER]: "Memory challenge. Watch the pattern of lights and repeat it back correctly. The sequence gets longer every round.",
  [GameType.COIN_FLIP]: "Pure prediction. Guess Heads or Tails before the coin lands. First to 5 correct guesses wins.",
  [GameType.NONE]: ""
};

const App: React.FC = () => {
  const [activeGame, setActiveGame] = useState<GameType>(GameType.NONE);
  const [gameMode, setGameMode] = useState<GameMode | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [commentaryLog, setCommentaryLog] = useState<string[]>([]);
  const [moveHistory, setMoveHistory] = useState<{action: string, time: string}[]>([]);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isCommentaryEnabled, setIsCommentaryEnabled] = useState<boolean>(false);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'game' | 'logs'>('game');
  
  const commentaryTimerRef = useRef<number | null>(null);

  const handleGameChange = (game: GameType) => {
    if (commentaryTimerRef.current) clearTimeout(commentaryTimerRef.current);
    setActiveGame(game);
    setGameMode(null); 
    setDifficulty(null);
    setCommentaryLog([]); 
    setMoveHistory([]); 
    setResetSignal(prev => prev + 1);
    setActiveTab('game'); 
  };

  const handleModeSelect = (mode: GameMode) => {
    setGameMode(mode);
    if (mode === GameMode.PVP) addCommentary(`Starting ${activeGame.replace(/_/g, ' ')} in ${mode} mode.`);
  };

  const handleDifficultySelect = (diff: Difficulty) => {
    setDifficulty(diff);
    addCommentary(`Starting ${activeGame.replace(/_/g, ' ')} vs AI (${diff}).`);
  };

  const addCommentary = (text: string) => {
    setCommentaryLog(prev => [...prev, text]);
  };

  const toggleCommentary = () => {
    setIsCommentaryEnabled(prev => {
      if (prev && commentaryTimerRef.current) clearTimeout(commentaryTimerRef.current);
      return !prev;
    });
  };

  const handleGameStateChange = (state: string, lastAction: string) => {
    const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setMoveHistory(prev => [...prev, { action: lastAction, time }]);

    if (commentaryTimerRef.current) clearTimeout(commentaryTimerRef.current);
    if (!isCommentaryEnabled) return;

    commentaryTimerRef.current = window.setTimeout(async () => {
      setIsThinking(true);
      try {
        const comment = await getGameCommentary(activeGame, state, lastAction);
        if (isCommentaryEnabled) addCommentary(comment);
      } catch (e) { console.error(e); } finally { setIsThinking(false); }
    }, 2500);
  };

  const handleReset = () => {
    if (commentaryTimerRef.current) clearTimeout(commentaryTimerRef.current);
    setResetSignal(prev => prev + 1);
    setCommentaryLog(prev => [...prev, "--- Game Reset ---"]);
    setMoveHistory([]);
  };

  const handleGameOver = (winnerMsg: string) => { console.log("Game Over:", winnerMsg); };

  const isGameReady = () => {
    if (activeGame === GameType.NONE) return false;
    if (gameMode === null) return false;
    if (gameMode === GameMode.PVE && difficulty === null && ![GameType.COIN_FLIP].includes(activeGame)) return false; 
    return true;
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      <header className="p-6 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">Duel Arena AI</h1>
            <p className="text-xs text-slate-500 mt-1">Powered by Gemini 2.5</p>
          </div>
          {activeGame !== GameType.NONE && (
            <Button variant="secondary" onClick={() => {setActiveGame(GameType.NONE); setActiveTab('game');}} className="text-sm">Back to Menu</Button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full p-4 md:p-8">
        <div className="flex gap-2 mb-6 bg-slate-800 p-1.5 rounded-xl shadow-inner">
           <button className={`flex-1 py-3 rounded-lg font-bold transition-all ${activeTab === 'game' ? 'bg-indigo-600 shadow-lg' : 'text-slate-400 hover:bg-slate-700/50'}`} onClick={() => setActiveTab('game')}>🎮 Game Arena</button>
           <button className={`flex-1 py-3 rounded-lg font-bold transition-all ${activeTab === 'logs' ? 'bg-indigo-600 shadow-lg' : 'text-slate-400 hover:bg-slate-700/50'}`} onClick={() => setActiveTab('logs')}>🎙️ Commentary</button>
        </div>

        <div className={activeTab === 'game' ? 'block animate-fade-in' : 'hidden'}>
          {activeGame === GameType.NONE ? (
             <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Object.keys(GameType).filter(k => k !== 'NONE').map(key => {
                    const type = GameType[key as keyof typeof GameType];
                    let icon = "🎮";
                    if (type === GameType.TIC_TAC_TOE) icon = "❌⭕";
                    if (type === GameType.CONNECT_FOUR) icon = "🔴🟡";
                    if (type === GameType.RPS) icon = "✂️";
                    if (type === GameType.DOTS_AND_BOXES) icon = "⬛";
                    if (type === GameType.MEMORY_DUEL) icon = "🃏";
                    if (type === GameType.GOMOKU) icon = "⚫";
                    if (type === GameType.MANCALA) icon = "🪵";
                    if (type === GameType.REVERSI) icon = "⚪";
                    if (type === GameType.PIG_GAME) icon = "🎲";
                    if (type === GameType.CHECKERS) icon = "🔴";
                    if (type === GameType.SOS) icon = "🆘";
                    if (type === GameType.BATTLESHIP) icon = "🚢";
                    if (type === GameType.MATH_DUEL) icon = "➗";
                    if (type === GameType.WORD_BUILDER) icon = "🔤";
                    if (type === GameType.GUESS_NUMBER) icon = "🔢";
                    if (type === GameType.REACTION_RACE) icon = "⚡";
                    if (type === GameType.SEQUENCE_MASTER) icon = "🧠";
                    if (type === GameType.COIN_FLIP) icon = "🪙";
                    
                    return (
                        <button 
                          key={key} 
                          onClick={() => handleGameChange(type)} 
                          className="bg-slate-800 p-6 rounded-xl hover:bg-slate-700 border border-slate-700 hover:border-indigo-500 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-indigo-500/20 active:scale-95 text-center flex flex-col items-center gap-2 group"
                        >
                            <div className="text-4xl group-hover:scale-110 transition-transform duration-300 drop-shadow-md">{icon}</div>
                            <div className="font-bold text-xs sm:text-sm text-slate-300 group-hover:text-white">{type.replace(/_/g, ' ')}</div>
                        </button>
                    )
                })}
             </div>
          ) : !isGameReady() ? (
             <div className="flex flex-col items-center justify-center h-full min-h-[400px] animate-fade-in bg-slate-800/30 rounded-2xl p-8 border border-slate-800">
                
                {/* Game Guide Section */}
                <div className="mb-8 text-center max-w-lg w-full">
                    <h2 className="text-3xl font-bold text-white mb-4">{activeGame.replace(/_/g, ' ')}</h2>
                    <div className="bg-indigo-900/30 border border-indigo-500/30 p-4 rounded-xl shadow-lg">
                        <h3 className="text-indigo-300 font-bold text-sm uppercase tracking-wider mb-2 flex items-center justify-center gap-2">
                          <span>📖</span> How to Play
                        </h3>
                        <p className="text-slate-300 leading-relaxed text-sm md:text-base">
                            {GAME_GUIDES[activeGame]}
                        </p>
                    </div>
                </div>

                {gameMode === null ? (
                  <>
                    <h3 className="text-xl font-bold text-slate-400 mb-6">Choose Your Opponent</h3>
                    <div className="flex gap-4 w-full max-w-md">
                        <button onClick={() => handleModeSelect(GameMode.PVE)} className="flex-1 bg-slate-700 hover:bg-indigo-600 p-8 rounded-xl text-xl font-bold transition-transform hover:-translate-y-1 shadow-lg">🤖 Vs AI</button>
                        <button onClick={() => handleModeSelect(GameMode.PVP)} className="flex-1 bg-slate-700 hover:bg-fuchsia-600 p-8 rounded-xl text-xl font-bold transition-transform hover:-translate-y-1 shadow-lg">👥 Vs Friend</button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-bold text-slate-400 mb-6">Select Difficulty</h3>
                    <div className="grid grid-cols-3 gap-4 w-full max-w-lg">
                        <button onClick={() => handleDifficultySelect(Difficulty.EASY)} className="bg-slate-700 hover:bg-green-600 p-6 rounded-xl font-bold transition-transform hover:-translate-y-1 shadow-lg">Easy</button>
                        <button onClick={() => handleDifficultySelect(Difficulty.MEDIUM)} className="bg-slate-700 hover:bg-yellow-600 p-6 rounded-xl font-bold transition-transform hover:-translate-y-1 shadow-lg">Medium</button>
                        <button onClick={() => handleDifficultySelect(Difficulty.HARD)} className="bg-slate-700 hover:bg-red-600 p-6 rounded-xl font-bold transition-transform hover:-translate-y-1 shadow-lg">Hard</button>
                    </div>
                    <div className="mt-8">
                       <Button variant="outline" onClick={() => setGameMode(null)}>Back</Button>
                    </div>
                  </>
                )}
             </div>
          ) : (
            <div className="flex flex-col items-center w-full">
              <div className="w-full flex justify-between items-center mb-6 bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                <h2 className="text-xl font-bold text-indigo-300">{activeGame.replace(/_/g, ' ')}</h2>
                <Button variant="outline" onClick={handleReset}>Restart</Button>
              </div>
              <div className="w-full flex justify-center min-h-[400px] bg-slate-900/50 rounded-2xl border border-slate-800 p-4 items-center shadow-inner">
                 {activeGame === GameType.TIC_TAC_TOE && <TicTacToe gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.CONNECT_FOUR && <ConnectFour gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.RPS && <RockPaperScissors gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.DOTS_AND_BOXES && <DotsAndBoxes gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.MEMORY_DUEL && <MemoryDuel gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} onRestart={handleReset} />}
                 {activeGame === GameType.GOMOKU && <Gomoku gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.MANCALA && <Mancala gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.REVERSI && <Reversi gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.PIG_GAME && <PigGame gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.CHECKERS && <Checkers gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.SOS && <SOSGame gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.BATTLESHIP && <Battleship gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.MATH_DUEL && <MathDuel gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.WORD_BUILDER && <WordBuilder gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.GUESS_NUMBER && <GuessNumber gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.REACTION_RACE && <ReactionRace gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.SEQUENCE_MASTER && <SequenceMaster gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
                 {activeGame === GameType.COIN_FLIP && <CoinFlip gameMode={gameMode} difficulty={difficulty || Difficulty.MEDIUM} onGameStateChange={handleGameStateChange} onGameOver={handleGameOver} resetSignal={resetSignal} />}
              </div>
            </div>
          )}
        </div>
        <div className={activeTab === 'logs' ? 'block animate-fade-in' : 'hidden'}>
            <AICommentary commentaryLog={commentaryLog} isThinking={isThinking} enabled={isCommentaryEnabled} onToggle={toggleCommentary} isVisible={activeTab === 'logs'} />
            <div className="mt-4"><MoveHistory moves={moveHistory} isVisible={activeTab === 'logs'} /></div>
        </div>
      </main>
    </div>
  );
};

export default App;
