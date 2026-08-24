import { describe, expect, it } from "vitest";
import {
  availableMarriages,
  BID_STEP,
  cardBeats,
  handPoints,
  hasMarriage,
  legalMoves,
  marriagePoints,
  MIN_BID,
  nextPlayer,
  suitLabel,
  trickValue,
  trickWinner,
  WINNING_SCORE,
} from "./rules";
import { Card, TrickCard } from "./types";

function card(suit: Card["suit"], rank: Card["rank"]): Card {
  return { suit, rank, id: `${suit}${rank}` };
}

describe("constants", () => {
  it("exposes the expected bidding constants", () => {
    expect(MIN_BID).toBe(100);
    expect(BID_STEP).toBe(5);
    expect(WINNING_SCORE).toBe(1000);
  });
});

describe("handPoints", () => {
  it("sums rank point values", () => {
    const hand = [card("S", "A"), card("H", "10"), card("D", "9")];
    // A=11, 10=10, 9=0
    expect(handPoints(hand)).toBe(21);
  });

  it("returns 0 for an empty hand", () => {
    expect(handPoints([])).toBe(0);
  });

  it("sums correctly across all rank types", () => {
    const hand = [
      card("S", "9"),
      card("S", "J"),
      card("S", "Q"),
      card("S", "K"),
      card("S", "10"),
      card("S", "A"),
    ];
    // 0 + 2 + 3 + 4 + 10 + 11 = 30
    expect(handPoints(hand)).toBe(30);
  });
});

describe("hasMarriage / availableMarriages", () => {
  it("detects a marriage when both K and Q of a suit are present", () => {
    const hand = [card("H", "K"), card("H", "Q"), card("S", "9")];
    expect(hasMarriage(hand, "H")).toBe(true);
  });

  it("returns false when only the king is present", () => {
    const hand = [card("H", "K"), card("S", "9")];
    expect(hasMarriage(hand, "H")).toBe(false);
  });

  it("returns false when only the queen is present", () => {
    const hand = [card("H", "Q"), card("S", "9")];
    expect(hasMarriage(hand, "H")).toBe(false);
  });

  it("returns false for a suit with neither card", () => {
    const hand = [card("H", "K"), card("H", "Q")];
    expect(hasMarriage(hand, "C")).toBe(false);
  });

  it("availableMarriages lists all suits with both K and Q", () => {
    const hand = [
      card("H", "K"),
      card("H", "Q"),
      card("S", "K"),
      card("S", "Q"),
      card("D", "K"),
    ];
    expect(availableMarriages(hand).sort()).toEqual(["H", "S"]);
  });

  it("availableMarriages returns empty array when no marriages exist", () => {
    expect(availableMarriages([card("H", "K"), card("S", "Q")])).toEqual([]);
  });
});

describe("marriagePoints", () => {
  it("returns the correct point value per suit", () => {
    expect(marriagePoints("S")).toBe(40);
    expect(marriagePoints("C")).toBe(60);
    expect(marriagePoints("D")).toBe(80);
    expect(marriagePoints("H")).toBe(100);
  });
});

describe("suitLabel", () => {
  it("maps suits to their symbol", () => {
    expect(suitLabel("S")).toBe("♠");
    expect(suitLabel("H")).toBe("♥");
    expect(suitLabel("D")).toBe("♦");
    expect(suitLabel("C")).toBe("♣");
  });
});

describe("nextPlayer", () => {
  it("cycles 0 -> 1 -> 2 -> 0", () => {
    expect(nextPlayer(0)).toBe(1);
    expect(nextPlayer(1)).toBe(2);
    expect(nextPlayer(2)).toBe(0);
  });
});

describe("legalMoves", () => {
  it("allows any card when leading (empty trick)", () => {
    const hand = [card("S", "9"), card("H", "K")];
    expect(legalMoves(hand, [], "D")).toEqual(hand);
  });

  it("must follow suit when possible", () => {
    const hand = [card("H", "9"), card("H", "K"), card("S", "A")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "Q") }];
    const legal = legalMoves(hand, trick, "S");
    expect(legal.map((c) => c.id).sort()).toEqual(["H9", "HK"]);
  });

  it("must play trump when unable to follow suit and holding trump", () => {
    const hand = [card("D", "9"), card("S", "K"), card("C", "A")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "Q") }];
    const legal = legalMoves(hand, trick, "S");
    expect(legal).toEqual([card("S", "K")]);
  });

  it("allows any card when unable to follow suit and holding no trump", () => {
    const hand = [card("D", "9"), card("C", "K"), card("C", "A")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "Q") }];
    const legal = legalMoves(hand, trick, "S");
    expect(legal).toEqual(hand);
  });

  it("allows any card when there is no trump suit and cannot follow", () => {
    const hand = [card("D", "9"), card("C", "K")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "Q") }];
    expect(legalMoves(hand, trick, null)).toEqual(hand);
  });
});

describe("cardBeats", () => {
  it("higher rank of the same suit beats lower rank", () => {
    expect(cardBeats(card("H", "A"), card("H", "K"), null)).toBe(true);
    expect(cardBeats(card("H", "K"), card("H", "A"), null)).toBe(false);
  });

  it("different non-trump suits never beat each other", () => {
    expect(cardBeats(card("H", "A"), card("S", "9"), null)).toBe(false);
    expect(cardBeats(card("S", "9"), card("H", "A"), null)).toBe(false);
  });

  it("trump beats any non-trump regardless of rank", () => {
    expect(cardBeats(card("S", "9"), card("H", "A"), "S")).toBe(true);
  });

  it("non-trump never beats trump", () => {
    expect(cardBeats(card("H", "A"), card("S", "9"), "S")).toBe(false);
  });

  it("compares by strength when both are trump", () => {
    expect(cardBeats(card("S", "A"), card("S", "K"), "S")).toBe(true);
    expect(cardBeats(card("S", "K"), card("S", "A"), "S")).toBe(false);
  });
});

describe("trickWinner", () => {
  it("picks the highest card of the lead suit when no trump played", () => {
    const trick: TrickCard[] = [
      { player: 0, card: card("H", "9") },
      { player: 1, card: card("H", "A") },
      { player: 2, card: card("H", "K") },
    ];
    expect(trickWinner(trick, "S")).toBe(1);
  });

  it("picks the trump card even if played last and lower value", () => {
    const trick: TrickCard[] = [
      { player: 0, card: card("H", "A") },
      { player: 1, card: card("H", "K") },
      { player: 2, card: card("S", "9") },
    ];
    expect(trickWinner(trick, "S")).toBe(2);
  });

  it("picks the higher trump when multiple trumps are played", () => {
    const trick: TrickCard[] = [
      { player: 0, card: card("S", "9") },
      { player: 1, card: card("S", "A") },
      { player: 2, card: card("H", "K") },
    ];
    expect(trickWinner(trick, "S")).toBe(1);
  });

  it("ignores off-suit non-trump cards entirely", () => {
    const trick: TrickCard[] = [
      { player: 0, card: card("H", "9") },
      { player: 1, card: card("C", "A") },
      { player: 2, card: card("H", "K") },
    ];
    expect(trickWinner(trick, "S")).toBe(2);
  });

  it("returns the sole player when trick has one card", () => {
    const trick: TrickCard[] = [{ player: 2, card: card("H", "9") }];
    expect(trickWinner(trick, null)).toBe(2);
  });
});

describe("trickValue", () => {
  it("sums the point values of all cards in the trick", () => {
    const trick: TrickCard[] = [
      { player: 0, card: card("H", "A") },
      { player: 1, card: card("S", "10") },
      { player: 2, card: card("D", "9") },
    ];
    expect(trickValue(trick)).toBe(21);
  });

  it("returns 0 for a trick of all zero-point cards", () => {
    const trick: TrickCard[] = [
      { player: 0, card: card("H", "9") },
      { player: 1, card: card("S", "9") },
    ];
    expect(trickValue(trick)).toBe(0);
  });
});
