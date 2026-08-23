import {
  Card,
  MARRIAGE_POINTS,
  PlayerId,
  RANK_POINTS,
  RANK_STRENGTH,
  Suit,
  TrickCard,
} from "./types";

export const MIN_BID = 100;
export const BID_STEP = 5;
export const WINNING_SCORE = 1000;

export function handPoints(cards: Card[]): number {
  return cards.reduce((sum, c) => sum + RANK_POINTS[c.rank], 0);
}

export function hasMarriage(hand: Card[], suit: Suit): boolean {
  return (
    hand.some((c) => c.suit === suit && c.rank === "K") &&
    hand.some((c) => c.suit === suit && c.rank === "Q")
  );
}

export function availableMarriages(hand: Card[]): Suit[] {
  const suits: Suit[] = ["S", "H", "D", "C"];
  return suits.filter((s) => hasMarriage(hand, s));
}

export function marriagePoints(suit: Suit): number {
  return MARRIAGE_POINTS[suit];
}

/** Legal cards a player may play given the current trick and trump. */
export function legalMoves(
  hand: Card[],
  currentTrick: TrickCard[],
  trump: Suit | null
): Card[] {
  if (currentTrick.length === 0) return hand;
  const leadSuit = currentTrick[0].card.suit;
  const followers = hand.filter((c) => c.suit === leadSuit);
  if (followers.length > 0) {
    return followers;
  }
  if (trump) {
    const trumps = hand.filter((c) => c.suit === trump);
    if (trumps.length > 0) return trumps;
  }
  return hand;
}

export function cardBeats(
  challenger: Card,
  best: Card,
  trump: Suit | null
): boolean {
  const challengerIsTrump = challenger.suit === trump;
  const bestIsTrump = best.suit === trump;
  if (challengerIsTrump && !bestIsTrump) return true;
  if (!challengerIsTrump && bestIsTrump) return false;
  if (challenger.suit !== best.suit) return false;
  return RANK_STRENGTH[challenger.rank] > RANK_STRENGTH[best.rank];
}

export function trickWinner(trick: TrickCard[], trump: Suit | null): PlayerId {
  let winner = trick[0];
  for (let i = 1; i < trick.length; i++) {
    if (cardBeats(trick[i].card, winner.card, trump)) {
      winner = trick[i];
    }
  }
  return winner.player;
}

export function trickValue(trick: TrickCard[]): number {
  return trick.reduce((sum, tc) => sum + RANK_POINTS[tc.card.rank], 0);
}

export function suitLabel(suit: Suit): string {
  return { S: "♠", H: "♥", D: "♦", C: "♣" }[suit];
}

export function nextPlayer(p: PlayerId): PlayerId {
  return ((p + 1) % 3) as PlayerId;
}
