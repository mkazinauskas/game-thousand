import { afterEach, describe, expect, it, vi } from "vitest";
import { aiChooseAction } from "./ai";
import { chooseBotAction } from "./bots";
import {
  createInitialGame,
  currentTurnPlayer,
  GameAction,
  reducer,
} from "./engine";
import {
  BID_STEP,
  handPoints,
  legalMoves,
  marriagePoints,
  MIN_BID,
  WINNING_SCORE,
} from "./rules";
import { BotLevel, GameState, PlayerId, PlayerInfo } from "./types";

const PLAYERS: PlayerInfo[] = [
  { id: 0, name: "you", isHuman: true },
  { id: 1, name: "bot1", isHuman: false },
  { id: 2, name: "bot2", isHuman: false },
];
const IDS: PlayerId[] = [0, 1, 2];
const MAX_ROUNDS = 300;
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

/** Repeatable random numbers (mulberry32), so a failing seed can be replayed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Strategy = (state: GameState, rng: () => number) => GameAction | null;

/** One bot level per seat. */
function seats(...levels: BotLevel[]): Strategy {
  return (state) => {
    const botLevel = levels[currentTurnPlayer(state)!];
    return chooseBotAction({ ...state, botLevel });
  };
}

/** A human who makes any allowed move: random bids, buries and legal cards. */
const randomHuman: Strategy = (state, rng) => {
  const player = currentTurnPlayer(state);
  if (player !== 0) return aiChooseAction(state);
  const hand = state.hands[player];
  if (state.phase === "bidding") {
    const next = Math.max(state.bidding.currentBid + BID_STEP, MIN_BID);
    return { type: "BID", player, amount: rng() < 0.4 ? next : "pass" };
  }
  if (state.phase === "burying") {
    const start = Math.floor(rng() * (hand.length - 2));
    return {
      type: "CONFIRM_BURY",
      cardIds: hand.slice(start, start + 3).map((c) => c.id),
    };
  }
  const legal = legalMoves(hand, state.currentTrick, state.trump);
  const card = legal[Math.floor(rng() * legal.length)];
  return { type: "PLAY_CARD", player, cardId: card.id };
};

function expectAllCardsInPlay(state: GameState) {
  const widow = state.phase === "bidding" ? state.widow : [];
  const cards = [
    ...IDS.flatMap((p) => [...state.hands[p], ...state.tricksWon[p]]),
    ...state.currentTrick.map((tc) => tc.card),
    ...state.buriedCards,
    ...widow,
  ];
  // plain check: expect() on every move made the suite time out on small servers
  if (cards.length !== 24 || new Set(cards.map((c) => c.id)).size !== 24) {
    throw new Error(`cards lost or duplicated: ${cards.map((c) => c.id)}`);
  }
}

function expectRoundScoredCorrectly(before: GameState, after: GameState) {
  const { declarer, made, bid, declarerPoints } =
    after.history[after.history.length - 1];
  expect(bid).toBeGreaterThanOrEqual(MIN_BID);
  expect(made).toBe(declarerPoints >= bid);
  for (const p of IDS) {
    const bonus = after.marriagesThisRound
      .filter((m) => m.player === p)
      .reduce((sum, m) => sum + marriagePoints(m.suit), 0);
    const buried = p === declarer ? handPoints(after.buriedCards) : 0;
    const points = handPoints(after.tricksWon[p]) + buried + bonus;
    expect(after.roundPoints[p]).toBe(points);
    const change = p === declarer ? (made ? bid : -bid) : points;
    expect(after.totalScores[p]).toBe(before.totalScores[p] + change);
  }
}

function playToTheEnd(seed: number, strategy: Strategy): GameState {
  const rng = seeded(seed);
  vi.spyOn(Math, "random").mockImplementation(rng);
  let state = createInitialGame(PLAYERS);

  while (state.phase !== "gameEnd") {
    if (state.round > MAX_ROUNDS) throw new Error("game never ends");
    const action: GameAction | null =
      state.phase === "roundEnd" ? { type: "NEXT_ROUND" } : strategy(state, rng);
    if (!action) throw new Error(`nobody can act in ${state.phase}`);

    const next = reducer(state, action);
    // the reducer returns the same state for a move it rejects
    if (next === state) throw new Error(`rejected ${JSON.stringify(action)}`);

    expectAllCardsInPlay(next);
    if (next.history.length > state.history.length) {
      expectRoundScoredCorrectly(state, next);
    }
    state = next;
  }
  return state;
}

function expectValidEnd(state: GameState) {
  const best = Math.max(...IDS.map((p) => state.totalScores[p]));
  expect(best).toBeGreaterThanOrEqual(WINNING_SCORE);
  expect(state.winner).not.toBeNull();
  expect(state.totalScores[state.winner!]).toBe(best);
  expect(state.history).toHaveLength(state.round);
  expect(currentTurnPlayer(state)).toBeNull();
  // nobody had already won in an earlier round
  for (const { scores } of state.history.slice(0, -1)) {
    expect(Math.max(...IDS.map((p) => scores[p]))).toBeLessThan(WINNING_SCORE);
  }
}

describe("full game simulation", { timeout: 60_000 }, () => {
  afterEach(() => vi.restoreAllMocks());

  function playAllSeeds(strategy: Strategy): Set<PlayerId | null> {
    const winners = new Set<PlayerId | null>();
    for (const seed of SEEDS) {
      try {
        const end = playToTheEnd(seed, strategy);
        expectValidEnd(end);
        winners.add(end.winner);
      } catch (error) {
        throw new Error(`seed ${seed}`, { cause: error });
      }
    }
    return winners;
  }

  it("three bots play to a winner, and every seat can win", () => {
    expect(playAllSeeds(aiChooseAction)).toEqual(new Set(IDS));
  });

  it("a human making random legal moves plays to a winner against two bots", () => {
    playAllSeeds(randomHuman);
  });

  it("every bot level plays allowed moves to a winner", () => {
    expectValidEnd(playToTheEnd(1, seats("easy", "hard", "expert")));
  });

  it.each([
    ["medium", "easy", 60],
    ["hard", "medium", 20],
  ] as const)("one %s bot beats two %s bots", (better, worse, games) => {
    let wins = 0;
    for (let seed = 1; seed <= games; seed++) {
      const strategy = seats(better, worse, worse);
      if (playToTheEnd(seed, strategy).winner === 0) wins++;
    }
    // equal bots would win a third of the games
    expect(wins / games).toBeGreaterThan(0.5);
  });

  it("starts a clean new game after the last one ended", () => {
    const next = reducer(playToTheEnd(1, aiChooseAction), {
      type: "NEW_GAME",
      botLevel: "medium",
    });
    expect(next).toMatchObject({
      phase: "bidding",
      round: 1,
      winner: null,
      history: [],
      totalScores: { 0: 0, 1: 0, 2: 0 },
    });
    expectAllCardsInPlay(next);
  });
});
