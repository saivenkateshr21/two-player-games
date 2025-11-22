
export enum GameType {
  NONE = 'NONE',
  TIC_TAC_TOE = 'TIC_TAC_TOE',
  CONNECT_FOUR = 'CONNECT_FOUR',
  RPS = 'ROCK_PAPER_SCISSORS',
  DOTS_AND_BOXES = 'DOTS_AND_BOXES',
  MEMORY_DUEL = 'MEMORY_DUEL',
  GOMOKU = 'GOMOKU',
  MANCALA = 'MANCALA',
  REVERSI = 'REVERSI',
  PIG_GAME = 'PIG_GAME',
  CHECKERS = 'CHECKERS',
  SOS = 'SOS',
  BATTLESHIP = 'BATTLESHIP',
  MATH_DUEL = 'MATH_DUEL',
  WORD_BUILDER = 'WORD_BUILDER',
  GUESS_NUMBER = 'GUESS_NUMBER',
  REACTION_RACE = 'REACTION_RACE',
  SEQUENCE_MASTER = 'SEQUENCE_MASTER',
  COIN_FLIP = 'COIN_FLIP'
}

export enum GameMode {
  PVP = 'Player vs Player',
  PVE = 'Player vs AI'
}

export enum Difficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard'
}

export enum Player {
  ONE = 'Player 1',
  TWO = 'Player 2',
  AI = 'AI',
  NONE = ''
}

export enum TTTMark {
  X = 'X',
  O = 'O',
  EMPTY = ''
}

export enum C4Disc {
  RED = 'RED',
  YELLOW = 'YELLOW',
  EMPTY = ''
}

export enum RPSMove {
  ROCK = 'ROCK',
  PAPER = 'PAPER',
  SCISSORS = 'SCISSORS',
  NONE = ''
}

export interface GameState {
  currentPlayer: Player;
  winner: Player | 'DRAW' | null;
  isGameOver: boolean;
}

export interface CommentaryRequest {
  gameName: string;
  boardState: string;
  lastAction: string;
}
