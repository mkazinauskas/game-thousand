import { describe, expect, it } from "vitest";
import { chooseBotAction } from "./bots";
import { createDeck } from "./deck";
import { createInitialGame, reducer } from "./engine";
import { BotLevel, GameState, PlayerInfo } from "./types";

const PLAYERS: PlayerInfo[] = [
  { id: 0, name: "you", isHuman: true },
  { id: 1, name: "bot1", isHuman: false },
  { id: 2, name: "bot2", isHuman: false },
];

/** Bot 1 won the bidding at 100 and holds these ten cards, widow included. */
function afterWidow(botLevel: BotLevel, ids: string[]): GameState {
  const deck = createDeck();
  const rest = deck.filter((c) => !ids.includes(c.id));
  const hand = deck.filter((c) => ids.includes(c.id));
  expect(hand).toHaveLength(10);
  const start = createInitialGame(PLAYERS, botLevel);
  return {
    ...start,
    phase: "burying",
    declarer: 1,
    finalBid: 100,
    bidding: { ...start.bidding, currentBid: 100, highBidder: 1 },
    hands: { 0: rest.slice(0, 7), 1: hand, 2: rest.slice(7) },
  };
}

// all hearts with the 100-point marriage, and the other aces
const STRONG = ["HA", "H10", "HK", "HQ", "HJ", "H9", "SA", "S10", "DA", "CA"];
const WEAK = ["S9", "SJ", "H9", "HJ", "D9", "DJ", "C9", "CJ", "SQ", "DQ"];

describe("raising the bid after taking the widow", () => {
  it.each(["medium", "hard", "expert"] as const)(
    "a %s bot raises once on a strong hand, then buries",
    (level) => {
      const before = afterWidow(level, STRONG);
      const raised = reducer(before, chooseBotAction(before)!);
      expect(raised.phase).toBe("burying");
      expect(raised.finalBid).toBeGreaterThan(100);
      expect(chooseBotAction(raised)?.type).toBe("CONFIRM_BURY");
    }
  );

  it.each(["medium", "hard", "expert"] as const)(
    "a %s bot does not raise on a weak hand",
    (level) => {
      const action = chooseBotAction(afterWidow(level, WEAK));
      expect(action?.type).toBe("CONFIRM_BURY");
    }
  );

  it("an easy bot never raises", () => {
    const action = chooseBotAction(afterWidow("easy", STRONG));
    expect(action?.type).toBe("CONFIRM_BURY");
  });
});
