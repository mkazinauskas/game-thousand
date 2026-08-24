import { describe, expect, it } from "vitest";
import { createDeck, deal, shuffle } from "./deck";
import { RANKS, SUITS } from "./types";

describe("createDeck", () => {
  it("creates 24 cards (4 suits x 6 ranks)", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(24);
  });

  it("contains every suit/rank combination exactly once", () => {
    const deck = createDeck();
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        const matches = deck.filter((c) => c.suit === suit && c.rank === rank);
        expect(matches).toHaveLength(1);
      }
    }
  });

  it("gives every card a unique id derived from suit+rank", () => {
    const deck = createDeck();
    const ids = deck.map((c) => c.id);
    expect(new Set(ids).size).toBe(24);
    for (const card of deck) {
      expect(card.id).toBe(`${card.suit}${card.rank}`);
    }
  });
});

describe("shuffle", () => {
  it("does not mutate the input array", () => {
    const original = [1, 2, 3, 4, 5];
    const copy = [...original];
    shuffle(original, () => 0.5);
    expect(original).toEqual(copy);
  });

  it("returns an array with the same elements (a permutation)", () => {
    const original = createDeck();
    const shuffled = shuffle(original);
    expect(shuffled).toHaveLength(original.length);
    expect(new Set(shuffled.map((c) => c.id))).toEqual(
      new Set(original.map((c) => c.id))
    );
  });

  it("is deterministic given a fixed rng", () => {
    const items = [1, 2, 3, 4, 5, 6];
    const makeRng = () => {
      let s = 0;
      return () => {
        s += 1;
        return ((s * 37) % 100) / 100;
      };
    };
    const a = shuffle(items, makeRng());
    const b = shuffle(items, makeRng());
    expect(a).toEqual(b);
  });

  it("with rng always returning 0, produces the reverse array (Fisher-Yates behavior)", () => {
    const items = [1, 2, 3, 4, 5];
    const result = shuffle(items, () => 0);
    // Fisher-Yates with j always = 0 swaps arr[i] with arr[0] each step.
    // Manually trace: [1,2,3,4,5]
    // i=4: swap(4,0) -> [5,2,3,4,1]
    // i=3: swap(3,0) -> [4,2,3,5,1]
    // i=2: swap(2,0) -> [3,2,4,5,1]
    // i=1: swap(1,0) -> [2,3,4,5,1]
    expect(result).toEqual([2, 3, 4, 5, 1]);
  });
});

describe("deal", () => {
  it("splits the deck into three 7-card hands and a 3-card widow", () => {
    const deck = createDeck();
    const { hands, widow } = deal(deck);
    expect(hands).toHaveLength(3);
    hands.forEach((h) => expect(h).toHaveLength(7));
    expect(widow).toHaveLength(3);
  });

  it("uses every card exactly once across hands and widow", () => {
    const deck = createDeck();
    const { hands, widow } = deal(deck);
    const all = [...hands[0], ...hands[1], ...hands[2], ...widow];
    expect(all).toHaveLength(24);
    expect(new Set(all.map((c) => c.id)).size).toBe(24);
    expect(new Set(all.map((c) => c.id))).toEqual(
      new Set(deck.map((c) => c.id))
    );
  });

  it("does not mutate the original deck argument order", () => {
    const deck = createDeck();
    const before = deck.map((c) => c.id);
    deal(deck);
    expect(deck.map((c) => c.id)).toEqual(before);
  });
});
