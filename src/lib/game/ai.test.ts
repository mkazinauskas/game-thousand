import { describe, expect, it } from "vitest";
import {
  aiChooseBury,
  aiChooseCard,
  aiChooseFollow,
  aiChooseLead,
  aiDecideBid,
  aiWantsToDeclareMarriage,
  estimateHandStrength,
} from "./ai";
import { MIN_BID } from "./rules";
import { Card, TrickCard } from "./types";

function card(suit: Card["suit"], rank: Card["rank"]): Card {
  return { suit, rank, id: `${suit}${rank}` };
}

describe("estimateHandStrength", () => {
  it("increases with raw hand points", () => {
    const weak = [card("S", "9"), card("H", "9")];
    const strong = [card("S", "A"), card("H", "A")];
    expect(estimateHandStrength(strong)).toBeGreaterThan(
      estimateHandStrength(weak)
    );
  });

  it("gives a bonus for holding a marriage", () => {
    const withoutMarriage = [card("S", "K"), card("H", "9")];
    const withMarriage = [card("S", "K"), card("S", "Q")];
    expect(estimateHandStrength(withMarriage)).toBeGreaterThan(
      estimateHandStrength(withoutMarriage)
    );
  });

  it("gives a bonus for a long suit (trump potential)", () => {
    const shortSuits = [
      card("S", "9"),
      card("H", "9"),
      card("D", "9"),
      card("C", "9"),
    ];
    const longSuit = [
      card("S", "9"),
      card("S", "J"),
      card("S", "Q"),
      card("S", "K"),
    ];
    expect(estimateHandStrength(longSuit)).toBeGreaterThan(
      estimateHandStrength(shortSuits)
    );
  });

  it("is deterministic for the same hand", () => {
    const hand = [card("S", "A"), card("H", "K"), card("H", "Q")];
    expect(estimateHandStrength(hand)).toBe(estimateHandStrength(hand));
  });
});

describe("aiDecideBid", () => {
  it("passes on a very weak hand when not required to bid the minimum", () => {
    const weakHand = [
      card("S", "9"),
      card("H", "9"),
      card("D", "9"),
      card("C", "9"),
      card("S", "J"),
    ];
    const result = aiDecideBid(weakHand, 0, false);
    expect(result).toBe("pass");
  });

  it("bids MIN_BID when forced to open and the hand clears the safety margin", () => {
    // A hand with lots of Aces/10s and a marriage should comfortably justify 100.
    const strongHand = [
      card("H", "A"),
      card("H", "10"),
      card("H", "K"),
      card("H", "Q"),
      card("S", "A"),
      card("D", "A"),
      card("C", "A"),
    ];
    const result = aiDecideBid(strongHand, 0, true);
    expect(result).toBe(MIN_BID);
  });

  it("passes when forced to open but hand strength is below MIN_BID threshold", () => {
    const weakHand = [
      card("S", "9"),
      card("H", "9"),
      card("D", "9"),
      card("C", "9"),
    ];
    const result = aiDecideBid(weakHand, 0, true);
    expect(result).toBe("pass");
  });

  it("raises by BID_STEP over the current bid when justified", () => {
    const strongHand = [
      card("H", "A"),
      card("H", "10"),
      card("H", "K"),
      card("H", "Q"),
      card("S", "A"),
      card("D", "A"),
      card("C", "A"),
    ];
    const result = aiDecideBid(strongHand, 100, false);
    expect(result).toBe(105);
  });

  it("passes rather than raising beyond its safe ceiling", () => {
    const modestHand = [card("S", "A"), card("H", "9")];
    const result = aiDecideBid(modestHand, 300, false);
    expect(result).toBe("pass");
  });

  it("never returns a bid amount below the requested next increment", () => {
    const strongHand = [
      card("H", "A"),
      card("H", "10"),
      card("H", "K"),
      card("H", "Q"),
      card("S", "A"),
      card("D", "A"),
      card("C", "A"),
      card("D", "10"),
    ];
    const result = aiDecideBid(strongHand, 150, false);
    if (result !== "pass") {
      expect(result).toBeGreaterThan(150);
      expect(result % 5).toBe(0);
    }
  });
});

describe("aiChooseBury", () => {
  it("returns exactly 3 cards", () => {
    const hand = [
      card("S", "9"),
      card("H", "9"),
      card("D", "9"),
      card("C", "9"),
      card("S", "A"),
      card("H", "A"),
      card("D", "A"),
      card("C", "A"),
      card("S", "K"),
      card("H", "K"),
    ];
    expect(aiChooseBury(hand, "S")).toHaveLength(3);
  });

  it("never buries trump cards while non-trump low cards are available", () => {
    const hand = [
      card("S", "9"), // trump, 0 pts
      card("H", "9"),
      card("D", "9"),
      card("C", "9"),
      card("H", "J"),
      card("D", "J"),
      card("C", "J"),
      card("S", "A"), // trump, high value
      card("H", "A"),
      card("D", "A"),
    ];
    const buried = aiChooseBury(hand, "S");
    expect(buried.every((c) => c.suit !== "S")).toBe(true);
  });

  it("prefers burying the lowest point-value non-trump cards", () => {
    const hand = [
      card("H", "9"), // 0 pts
      card("D", "9"), // 0 pts
      card("C", "J"), // 2 pts
      card("H", "A"), // 11 pts
      card("D", "A"), // 11 pts
      card("C", "A"), // 11 pts
      card("H", "10"), // 10 pts
      card("D", "10"), // 10 pts
      card("C", "10"), // 10 pts
      card("H", "Q"), // 3 pts
    ];
    const buried = aiChooseBury(hand, "S");
    const ids = buried.map((c) => c.id).sort();
    expect(ids).toEqual(["CJ", "D9", "H9"]);
  });

  it("does not mutate the input hand", () => {
    const hand = [
      card("S", "9"),
      card("H", "K"),
      card("D", "A"),
      card("C", "10"),
    ];
    const before = hand.map((c) => c.id);
    aiChooseBury(hand, "S");
    expect(hand.map((c) => c.id)).toEqual(before);
  });

  it("handles a null trump gracefully (no cards treated as trump)", () => {
    const hand = [
      card("H", "9"),
      card("D", "9"),
      card("C", "J"),
      card("S", "A"),
    ];
    const buried = aiChooseBury(hand, null);
    expect(buried).toHaveLength(3);
  });
});

describe("aiWantsToDeclareMarriage", () => {
  it("wants to declare when the suit has not already been declared", () => {
    expect(aiWantsToDeclareMarriage([], "H", ["S"])).toBe(true);
  });

  it("does not want to declare an already-declared suit", () => {
    expect(aiWantsToDeclareMarriage([], "H", ["H", "S"])).toBe(false);
  });
});

describe("aiChooseLead", () => {
  it("leads the king of the highest-value undeclared marriage when available", () => {
    const hand = [
      card("S", "K"),
      card("S", "Q"),
      card("H", "K"),
      card("H", "Q"),
      card("D", "9"),
    ];
    const led = aiChooseLead(hand, null, []);
    expect(led).toEqual(card("H", "K")); // Hearts (100) > Spades (40)
  });

  it("skips already-declared marriages", () => {
    const hand = [
      card("S", "K"),
      card("S", "Q"),
      card("H", "K"),
      card("H", "Q"),
      card("D", "9"),
    ];
    const led = aiChooseLead(hand, null, ["H"]);
    expect(led).toEqual(card("S", "K"));
  });

  it("prefers leading from the longest non-trump suit when no marriage available", () => {
    const hand = [
      card("S", "9"),
      card("S", "J"),
      card("S", "Q"),
      card("H", "9"),
      card("D", "K"), // trump
    ];
    const led = aiChooseLead(hand, "D", []);
    expect(led.suit).toBe("S");
    expect(led).toEqual(card("S", "9")); // lowest strength in the longest suit
  });

  it("falls back to trump suit cards if hand is entirely trump", () => {
    const hand = [card("D", "9"), card("D", "K"), card("D", "A")];
    const led = aiChooseLead(hand, "D", []);
    expect(led.suit).toBe("D");
  });

  it("returns a card from the hand even for a single-card hand", () => {
    const hand = [card("H", "9")];
    expect(aiChooseLead(hand, null, [])).toEqual(card("H", "9"));
  });
});

describe("aiChooseFollow", () => {
  it("must obey legal move constraints (follows suit when possible)", () => {
    const hand = [card("H", "9"), card("H", "K"), card("S", "A")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "Q") }];
    const chosen = aiChooseFollow(hand, trick, "S");
    expect(chosen.suit).toBe("H");
  });

  it("wins cheaply when the trick already carries points", () => {
    // Rank strength order in this game is 9 < J < Q < K < 10 < A, so both Q
    // and K beat a led J; the cheapest winner (Q) should be chosen over K.
    const hand = [card("H", "9"), card("H", "Q"), card("H", "K")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "J") }];
    const chosen = aiChooseFollow(hand, trick, null);
    expect(chosen).toEqual(card("H", "Q"));
  });

  it("as last player, wins the trick even if it currently carries zero points", () => {
    const hand = [card("H", "9"), card("H", "K")];
    const trick: TrickCard[] = [
      { player: 0, card: card("H", "9") },
      { player: 1, card: card("D", "9") },
    ];
    const chosen = aiChooseFollow(hand, trick, null);
    expect(chosen).toEqual(card("H", "K"));
  });

  it("dumps a low off-suit non-trump card when it cannot win and is not the last player", () => {
    const hand = [card("D", "9"), card("D", "A"), card("C", "9")];
    // Lead suit is Hearts (hand has none), trump is Spades (hand has none).
    const trick: TrickCard[] = [{ player: 0, card: card("H", "A") }];
    const chosen = aiChooseFollow(hand, trick, "S");
    expect(["D9", "C9"]).toContain(chosen.id);
  });

  it("never returns an illegal card", () => {
    const hand = [card("H", "9"), card("H", "K"), card("S", "A"), card("D", "9")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "Q") }];
    const chosen = aiChooseFollow(hand, trick, "S");
    expect(["H9", "HK"]).toContain(chosen.id);
  });
});

describe("aiChooseCard", () => {
  it("delegates to aiChooseLead when the trick is empty", () => {
    const hand = [card("S", "K"), card("S", "Q"), card("D", "9")];
    const chosen = aiChooseCard(hand, [], null, []);
    expect(chosen).toEqual(card("S", "K"));
  });

  it("delegates to aiChooseFollow when the trick already has cards", () => {
    const hand = [card("H", "9"), card("H", "K")];
    const trick: TrickCard[] = [{ player: 0, card: card("H", "Q") }];
    const chosen = aiChooseCard(hand, trick, null, []);
    expect(chosen.suit).toBe("H");
  });
});
