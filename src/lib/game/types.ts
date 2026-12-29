export type Suit = "S" | "H" | "D" | "C";
export type Rank = "9" | "J" | "Q" | "K" | "10" | "A";

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

export const SUITS: Suit[] = ["S", "H", "D", "C"];
export const RANKS: Rank[] = ["9", "J", "Q", "K", "10", "A"];

export const RANK_POINTS: Record<Rank, number> = {
  "9": 0,
  J: 2,
  Q: 3,
  K: 4,
  "10": 10,
  A: 11,
};

export const RANK_STRENGTH: Record<Rank, number> = {
  "9": 0,
  J: 1,
  Q: 2,
  K: 3,
  "10": 4,
  A: 5,
};

export const MARRIAGE_POINTS: Record<Suit, number> = {
  S: 40,
  C: 60,
  D: 80,
  H: 100,
};

export type PlayerId = 0 | 1 | 2;

export interface PlayerInfo {
  id: PlayerId;
  name: string;
  isHuman: boolean;
}

export const BOT_LEVELS = ["easy", "medium", "hard", "expert"] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

export type GamePhase =
  | "bidding"
  | "burying"
  | "playing"
  | "roundEnd"
  | "gameEnd";

export interface BidState {
  currentBid: number;
  highBidder: PlayerId | null;
  passed: Record<PlayerId, boolean>;
  turn: PlayerId;
}

export interface TrickCard {
  player: PlayerId;
  card: Card;
}

export interface Marriage {
  player: PlayerId;
  suit: Suit;
  round: number;
}

export interface RoundLogEntry {
  round: number;
  declarer: PlayerId;
  bid: number;
  declarerPoints: number;
  made: boolean;
  scores: Record<PlayerId, number>;
}

export interface LogEntry {
  id: string;
  key: string;
  params?: Record<string, string | number>;
}

export interface GameState {
  players: PlayerInfo[];
  botLevel: BotLevel;
  dealer: PlayerId;
  round: number;
  phase: GamePhase;
  hands: Record<PlayerId, Card[]>;
  widow: Card[];
  buriedCards: Card[];
  bidding: BidState;
  declarer: PlayerId | null;
  finalBid: number;
  trump: Suit | null;
  marriagesThisRound: Marriage[];
  trickLeader: PlayerId | null;
  currentTrick: TrickCard[];
  lastTrick: TrickCard[];
  tricksWon: Record<PlayerId, Card[]>;
  roundPoints: Record<PlayerId, number>;
  totalScores: Record<PlayerId, number>;
  buryingSelection: string[];
  history: RoundLogEntry[];
  winner: PlayerId | null;
  log: LogEntry[];
}

export type Locale = "en" | "lt";
