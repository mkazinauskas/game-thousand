import {
  availableMarriages,
  BID_STEP,
  cardBeats,
  handPoints,
  legalMoves,
  marriagePoints,
  MIN_BID,
} from "./rules";
import { currentTurnPlayer, GameAction } from "./engine";
import {
  Card,
  GameState,
  RANK_POINTS,
  RANK_STRENGTH,
  Suit,
  TrickCard,
} from "./types";

const WIDOW_AVERAGE = 13;

function longestSuitLength(hand: Card[]): { suit: Suit; length: number } {
  const counts: Record<Suit, number> = { S: 0, H: 0, D: 0, C: 0 };
  for (const c of hand) counts[c.suit]++;
  let best: Suit = "S";
  for (const s of Object.keys(counts) as Suit[]) {
    if (counts[s] > counts[best]) best = s;
  }
  return { suit: best, length: counts[best] };
}

/** Rough estimate of how many points this hand could realistically take as declarer. */
export function estimateHandStrength(hand: Card[]): number {
  const base = handPoints(hand);
  const marriages = availableMarriages(hand);
  const marriageBonus = marriages.reduce(
    (sum, s) => sum + marriagePoints(s) * 0.35,
    0
  );
  const { length } = longestSuitLength(hand);
  const trumpBonus = Math.max(0, length - 3) * 8;
  return Math.round(base + marriageBonus + trumpBonus + WIDOW_AVERAGE);
}

export function aiDecideBid(
  hand: Card[],
  currentBid: number,
  mustBidAtLeastMin: boolean
): number | "pass" {
  const strength = estimateHandStrength(hand);
  const safeCeiling = strength - 10;
  const nextBid = Math.max(currentBid + BID_STEP, MIN_BID);
  if (mustBidAtLeastMin && currentBid === 0) {
    return safeCeiling >= MIN_BID ? MIN_BID : "pass";
  }
  if (nextBid <= safeCeiling) {
    return nextBid;
  }
  return "pass";
}

/** Choose which 3 cards the AI declarer buries from its 10-card hand. */
export function aiChooseBury(hand: Card[], trump: Suit | null): Card[] {
  const sorted = [...hand].sort((a, b) => {
    const aTrump = a.suit === trump ? 1 : 0;
    const bTrump = b.suit === trump ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    return RANK_POINTS[a.rank] - RANK_POINTS[b.rank];
  });
  return sorted.slice(0, 3);
}

export function aiWantsToDeclareMarriage(
  hand: Card[],
  suit: Suit,
  alreadyDeclared: Suit[]
): boolean {
  return !alreadyDeclared.includes(suit);
}

export function aiChooseLead(
  hand: Card[],
  trump: Suit | null,
  declaredMarriages: Suit[]
): Card {
  const marriages = availableMarriages(hand).filter(
    (s) => !declaredMarriages.includes(s)
  );
  if (marriages.length > 0) {
    const best = marriages.sort(
      (a, b) => marriagePoints(b) - marriagePoints(a)
    )[0];
    const king = hand.find((c) => c.suit === best && c.rank === "K");
    if (king) return king;
  }

  const nonTrump = hand.filter((c) => c.suit !== trump);
  const pool = nonTrump.length > 0 ? nonTrump : hand;
  const bySuit = new Map<Suit, Card[]>();
  for (const c of pool) {
    const arr = bySuit.get(c.suit) ?? [];
    arr.push(c);
    bySuit.set(c.suit, arr);
  }
  let longest: Card[] = [];
  for (const arr of bySuit.values()) {
    if (arr.length > longest.length) longest = arr;
  }
  const lowCard = [...longest].sort(
    (a, b) => RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]
  )[0];
  return lowCard ?? pool[0] ?? hand[0];
}

export function aiChooseFollow(
  hand: Card[],
  currentTrick: TrickCard[],
  trump: Suit | null
): Card {
  const legal = legalMoves(hand, currentTrick, trump);
  const leadSuit = currentTrick[0].card.suit;

  let currentBest = currentTrick[0].card;
  for (let i = 1; i < currentTrick.length; i++) {
    if (cardBeats(currentTrick[i].card, currentBest, trump)) {
      currentBest = currentTrick[i].card;
    }
  }
  const winningCards = legal.filter((c) => cardBeats(c, currentBest, trump));

  const trickPoints =
    currentTrick.reduce((s, tc) => s + RANK_POINTS[tc.card.rank], 0);
  const isLastPlayer = currentTrick.length === 2;

  if (winningCards.length > 0 && (trickPoints > 0 || isLastPlayer)) {
    const cheapest = [...winningCards].sort(
      (a, b) => RANK_STRENGTH[a.rank] - RANK_STRENGTH[b.rank]
    )[0];
    return cheapest;
  }

  const offSuitNonTrump = legal.filter(
    (c) => c.suit !== leadSuit && c.suit !== trump
  );
  const pool = offSuitNonTrump.length > 0 ? offSuitNonTrump : legal;
  return [...pool].sort(
    (a, b) => RANK_POINTS[a.rank] - RANK_POINTS[b.rank]
  )[0];
}

export function aiChooseCard(
  hand: Card[],
  currentTrick: TrickCard[],
  trump: Suit | null,
  declaredMarriages: Suit[]
): Card {
  if (currentTrick.length === 0) {
    return aiChooseLead(hand, trump, declaredMarriages);
  }
  return aiChooseFollow(hand, currentTrick, trump);
}

/** The move a bot makes for whoever's turn it is, or null when nobody is to act. */
export function aiChooseAction(state: GameState): GameAction | null {
  const player = currentTurnPlayer(state);
  if (player === null) return null;
  const hand = state.hands[player];
  if (state.phase === "bidding") {
    return {
      type: "BID",
      player,
      amount: aiDecideBid(hand, state.bidding.currentBid, false),
    };
  }
  if (state.phase === "burying") {
    return {
      type: "CONFIRM_BURY",
      cardIds: aiChooseBury(hand, state.trump).map((c) => c.id),
    };
  }
  const card = aiChooseCard(
    hand,
    state.currentTrick,
    state.trump,
    state.marriagesThisRound.map((m) => m.suit)
  );
  return { type: "PLAY_CARD", player, cardId: card.id };
}

export { cardBeats };
