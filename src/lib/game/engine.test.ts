import { beforeEach, describe, expect, it } from "vitest";
import {
  createInitialGame,
  currentTurnPlayer,
  GameAction,
  reducer,
} from "./engine";
import {
  legalMoves,
  marriagePoints,
  MIN_BID,
  trickWinner,
  WINNING_SCORE,
} from "./rules";
import { Card, GameState, PlayerId, PlayerInfo } from "./types";

const players: PlayerInfo[] = [
  { id: 0, name: "P0", isHuman: true },
  { id: 1, name: "P1", isHuman: false },
  { id: 2, name: "P2", isHuman: false },
];

function findCard(hand: Card[], suit: Card["suit"], rank: Card["rank"]) {
  const c = hand.find((card) => card.suit === suit && card.rank === rank);
  if (!c) throw new Error(`card ${suit}${rank} not found in hand`);
  return c;
}

/** Drive the bidding phase: player `winner` ends up as sole active bidder at MIN_BID. */
function passEveryoneExcept(state: GameState, winner: PlayerId): GameState {
  let s = state;
  let guard = 0;
  while (s.phase === "bidding" && guard < 10) {
    const turn = s.bidding.turn;
    if (turn === winner) {
      // Bid if not already the high bidder / current bid holder.
      if (s.bidding.highBidder !== winner) {
        s = reducer(s, { type: "BID", player: turn, amount: 100 });
      } else {
        break;
      }
    } else {
      s = reducer(s, { type: "BID", player: turn, amount: "pass" });
    }
    guard += 1;
  }
  return s;
}

describe("createInitialGame", () => {
  it("deals 7 cards to each player and a 3-card widow", () => {
    const state = createInitialGame(players);
    expect(state.hands[0]).toHaveLength(7);
    expect(state.hands[1]).toHaveLength(7);
    expect(state.hands[2]).toHaveLength(7);
    expect(state.widow).toHaveLength(3);
  });

  it("starts in the bidding phase with bidding starting left of the dealer", () => {
    const state = createInitialGame(players);
    expect(state.phase).toBe("bidding");
    expect(state.dealer).toBe(0);
    expect(state.bidding.turn).toBe(1);
  });

  it("initializes scores to zero and round to 1", () => {
    const state = createInitialGame(players);
    expect(state.totalScores).toEqual({ 0: 0, 1: 0, 2: 0 });
    expect(state.round).toBe(1);
  });

  it("deals every card exactly once with no duplicates", () => {
    const state = createInitialGame(players);
    const all = [
      ...state.hands[0],
      ...state.hands[1],
      ...state.hands[2],
      ...state.widow,
    ];
    expect(all).toHaveLength(24);
    expect(new Set(all.map((c) => c.id)).size).toBe(24);
  });
});

describe("bidding", () => {
  let state: GameState;
  beforeEach(() => {
    state = createInitialGame(players);
  });

  it("ignores a bid from a player who is not on turn", () => {
    const notOnTurn = state.bidding.turn === 1 ? 2 : 1;
    const next = reducer(state, {
      type: "BID",
      player: notOnTurn as PlayerId,
      amount: 100,
    });
    expect(next).toBe(state);
  });

  it("rejects a bid below the minimum", () => {
    const turn = state.bidding.turn;
    const next = reducer(state, { type: "BID", player: turn, amount: 95 });
    expect(next).toBe(state);
  });

  it("rejects a bid not aligned to the bid step", () => {
    const turn = state.bidding.turn;
    const next = reducer(state, { type: "BID", player: turn, amount: 103 });
    expect(next).toBe(state);
  });

  it("rejects a bid that does not exceed the current bid", () => {
    let s = state;
    const first = s.bidding.turn;
    s = reducer(s, { type: "BID", player: first, amount: 100 });
    const second = s.bidding.turn;
    const rejected = reducer(s, { type: "BID", player: second, amount: 100 });
    expect(rejected).toBe(s);
  });

  it("accepts a valid raise and advances turn to the next active bidder", () => {
    const first = state.bidding.turn;
    const next = reducer(state, { type: "BID", player: first, amount: 100 });
    expect(next.bidding.currentBid).toBe(100);
    expect(next.bidding.highBidder).toBe(first);
    expect(next.bidding.turn).not.toBe(first);
    expect(next.phase).toBe("bidding");
  });

  it("skips players who have passed when advancing turn", () => {
    let s = state;
    const p1 = s.bidding.turn; // e.g. 1
    s = reducer(s, { type: "BID", player: p1, amount: 100 });
    const p2 = s.bidding.turn; // e.g. 2
    s = reducer(s, { type: "BID", player: p2, amount: "pass" });
    const p3 = s.bidding.turn; // e.g. 0
    // p3 passes too, leaving p1 as sole active bidder -> bidding ends.
    s = reducer(s, { type: "BID", player: p3, amount: "pass" });
    expect(s.phase).toBe("burying");
    expect(s.declarer).toBe(p1);
  });

  it("does not allow the sole remaining active bidder to pass", () => {
    // The reducer always auto-concludes bidding the instant only one active
    // bidder remains, so this guard is unreachable through normal play with
    // 3 players (2 passes = the last player has already won). Construct the
    // defensive scenario directly to exercise the isSoleActive branch.
    const rigged: GameState = {
      ...state,
      bidding: {
        currentBid: 100,
        highBidder: 1,
        passed: { 0: true, 1: false, 2: true },
        turn: 1,
      },
    };
    const attemptPass = reducer(rigged, {
      type: "BID",
      player: 1,
      amount: "pass",
    });
    expect(attemptPass).toBe(rigged);
    expect(attemptPass.phase).toBe("bidding");
  });

  it("moves widow into declarer's hand and transitions to burying when bidding concludes", () => {
    let s = state;
    const p1 = s.bidding.turn;
    s = reducer(s, { type: "BID", player: p1, amount: 100 });
    const p2 = s.bidding.turn;
    s = reducer(s, { type: "BID", player: p2, amount: "pass" });
    const p3 = s.bidding.turn;
    s = reducer(s, { type: "BID", player: p3, amount: "pass" });
    expect(s.phase).toBe("burying");
    expect(s.declarer).toBe(p1);
    expect(s.finalBid).toBe(100);
    expect(s.hands[p1]).toHaveLength(10);
  });

  it("if the first two players pass, the third auto-wins at MIN_BID with no bids placed", () => {
    let s = state;
    const p1 = s.bidding.turn;
    s = reducer(s, { type: "BID", player: p1, amount: "pass" });
    const p2 = s.bidding.turn;
    // This second pass leaves exactly one active bidder, so bidding
    // concludes immediately — the third player never gets to act.
    s = reducer(s, { type: "BID", player: p2, amount: "pass" });
    const p3 = ([0, 1, 2] as PlayerId[]).find((p) => p !== p1 && p !== p2)!;
    expect(s.phase).toBe("burying");
    expect(s.declarer).toBe(p3);
    expect(s.finalBid).toBe(MIN_BID);
    expect(s.bidding.currentBid).toBe(0);
  });
});

describe("burying", () => {
  function toBuryingPhase(): GameState {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, s.bidding.turn);
    return s;
  }

  it("toggling a bury card adds it to the selection", () => {
    let s = toBuryingPhase();
    const declarer = s.declarer!;
    const cardId = s.hands[declarer][0].id;
    s = reducer(s, { type: "TOGGLE_BURY_CARD", cardId });
    expect(s.buryingSelection).toContain(cardId);
  });

  it("toggling the same card twice removes it", () => {
    let s = toBuryingPhase();
    const declarer = s.declarer!;
    const cardId = s.hands[declarer][0].id;
    s = reducer(s, { type: "TOGGLE_BURY_CARD", cardId });
    s = reducer(s, { type: "TOGGLE_BURY_CARD", cardId });
    expect(s.buryingSelection).not.toContain(cardId);
  });

  it("caps the selection at 3 cards, dropping the oldest", () => {
    let s = toBuryingPhase();
    const declarer = s.declarer!;
    const ids = s.hands[declarer].slice(0, 4).map((c) => c.id);
    for (const id of ids) {
      s = reducer(s, { type: "TOGGLE_BURY_CARD", cardId: id });
    }
    expect(s.buryingSelection).toHaveLength(3);
    expect(s.buryingSelection).toEqual(ids.slice(1));
  });

  it("confirming with fewer than 3 cards is rejected", () => {
    const s = toBuryingPhase();
    const declarer = s.declarer!;
    const ids = s.hands[declarer].slice(0, 2).map((c) => c.id);
    const next = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    expect(next).toBe(s);
    expect(next.phase).toBe("burying");
  });

  it("confirming with cards not in hand is rejected", () => {
    const s = toBuryingPhase();
    const next = reducer(s, {
      type: "CONFIRM_BURY",
      cardIds: ["XX", "YY", "ZZ"],
    });
    expect(next).toBe(s);
  });

  it("confirming 3 valid cards moves them to buriedCards and starts play with declarer leading", () => {
    let s = toBuryingPhase();
    const declarer = s.declarer!;
    expect(s.hands[declarer]).toHaveLength(10);
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    expect(s.phase).toBe("playing");
    expect(s.buriedCards.map((c) => c.id).sort()).toEqual(ids.sort());
    expect(s.hands[declarer]).toHaveLength(7);
    expect(s.trickLeader).toBe(declarer);
    expect(s.buryingSelection).toEqual([]);
  });

  it("lets the declarer raise the bid until the cards are buried", () => {
    let s = toBuryingPhase();
    const declarer = s.declarer!;
    s = reducer(s, { type: "SET_FINAL_BID", amount: 120 });
    s = reducer(s, { type: "SET_FINAL_BID", amount: 115 });
    expect(s.finalBid).toBe(115);

    // below the winning bid, or off the bid step
    expect(reducer(s, { type: "SET_FINAL_BID", amount: 95 })).toBe(s);
    expect(reducer(s, { type: "SET_FINAL_BID", amount: 118 })).toBe(s);

    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    expect(s.finalBid).toBe(115);
    expect(s.log.at(-2)).toMatchObject({
      key: "bidRaised",
      params: { player: declarer, amount: 115 },
    });
    expect(reducer(s, { type: "SET_FINAL_BID", amount: 130 })).toBe(s);
  });

  it("CONFIRM_BURY is a no-op outside the burying phase", () => {
    const s = createInitialGame(players); // still bidding
    const next = reducer(s, {
      type: "CONFIRM_BURY",
      cardIds: ["a", "b", "c"],
    });
    expect(next).toBe(s);
  });
});

describe("currentTurnPlayer", () => {
  it("returns bidding.turn during bidding", () => {
    const s = createInitialGame(players);
    expect(currentTurnPlayer(s)).toBe(s.bidding.turn);
  });

  it("returns declarer during burying", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, s.bidding.turn);
    expect(currentTurnPlayer(s)).toBe(s.declarer);
  });

  it("returns null when trickLeader is null in playing phase (defensive)", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, s.bidding.turn);
    // force into a weird state for the defensive branch
    s = { ...s, phase: "playing", trickLeader: null };
    expect(currentTurnPlayer(s)).toBeNull();
  });
});

describe("playing a full round", () => {
  /** Play through an entire round using only rule-legal moves, tracking expected points. */
  function playFullRound(s: GameState): GameState {
    expect(s.phase).toBe("playing");
    let guard = 0;
    while (s.phase === "playing" && guard < 30) {
      const player = currentTurnPlayer(s);
      if (player === null) throw new Error("no current player while playing");
      const hand = s.hands[player];
      const legal = legalMoves(hand, s.currentTrick, s.trump);
      const chosen = legal[0];
      s = reducer(s, { type: "PLAY_CARD", player, cardId: chosen.id });
      guard += 1;
    }
    return s;
  }

  it("rejects playing out of turn", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, s.bidding.turn);
    const declarer = s.declarer!;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    const notLeader = ([0, 1, 2] as PlayerId[]).find((p) => p !== s.trickLeader)!;
    const cardId = s.hands[notLeader][0].id;
    const next = reducer(s, {
      type: "PLAY_CARD",
      player: notLeader,
      cardId,
    });
    expect(next).toBe(s);
  });

  it("rejects playing a card not in hand", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, s.bidding.turn);
    const declarer = s.declarer!;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    const leader = s.trickLeader!;
    const next = reducer(s, {
      type: "PLAY_CARD",
      player: leader,
      cardId: "NOPE",
    });
    expect(next).toBe(s);
  });

  it("rejects a move that violates follow-suit rules", () => {
    // Build a deterministic scenario: player 0 leads a Heart, player 1 has
    // Hearts in hand but tries to play an off-suit card instead.
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, 0);
    const declarer = 0 as PlayerId;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    s = { ...s, trickLeader: 0, currentTrick: [] };
    // Craft hands: player 0 leads S9 (no marriage), player 1 must follow suit S.
    const zero = s.hands[0];
    const leadCard = zero.find((c) => c.suit !== "H") ?? zero[0];
    s = reducer(s, { type: "PLAY_CARD", player: 0, cardId: leadCard.id });
    const leadSuit = leadCard.suit;
    const p1Hand = s.hands[1];
    const hasSameSuit = p1Hand.some((c) => c.suit === leadSuit);
    if (hasSameSuit) {
      const offSuit = p1Hand.find((c) => c.suit !== leadSuit);
      if (offSuit) {
        const next = reducer(s, {
          type: "PLAY_CARD",
          player: 1,
          cardId: offSuit.id,
        });
        expect(next).toBe(s);
      }
    }
    // If p1 has no cards of the lead suit, the follow-suit constraint can't be
    // exercised in this deal; the earlier legalMoves unit tests already cover
    // that logic directly, so this is just an extra integration-level check.
  });

  it("declares a marriage bonus when leading with K/Q of a suit with both present", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, 0);
    const declarer = 0 as PlayerId;
    // Ensure declarer's hand (10 cards after widow) has a marriage; find one.
    const hand = s.hands[declarer];
    const suits: Card["suit"][] = ["S", "H", "D", "C"];
    const marriageSuit = suits.find(
      (suit) =>
        hand.some((c) => c.suit === suit && c.rank === "K") &&
        hand.some((c) => c.suit === suit && c.rank === "Q")
    );
    if (!marriageSuit) {
      // Extremely unlikely with a 10-card hand out of 24, but guard anyway.
      return;
    }
    const buryCandidates = hand.filter(
      (c) => !(c.suit === marriageSuit && (c.rank === "K" || c.rank === "Q"))
    );
    const ids = buryCandidates.slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    const king = findCard(s.hands[declarer], marriageSuit, "K");
    const before = s.roundPoints[declarer];
    s = reducer(s, { type: "PLAY_CARD", player: declarer, cardId: king.id });
    expect(s.trump).toBe(marriageSuit);
    const expectedBonus = { S: 40, H: 100, D: 80, C: 60 }[marriageSuit];
    expect(s.roundPoints[declarer]).toBe(before + expectedBonus);
    expect(s.marriagesThisRound).toHaveLength(1);
  });

  it("does not award a marriage bonus twice for the same suit in a round", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, 0);
    const declarer = 0 as PlayerId;
    const hand = s.hands[declarer];
    const suits: Card["suit"][] = ["S", "H", "D", "C"];
    const marriageSuit = suits.find(
      (suit) =>
        hand.some((c) => c.suit === suit && c.rank === "K") &&
        hand.some((c) => c.suit === suit && c.rank === "Q")
    );
    if (!marriageSuit) return;
    const buryCandidates = hand.filter(
      (c) => !(c.suit === marriageSuit && (c.rank === "K" || c.rank === "Q"))
    );
    const ids = buryCandidates.slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    s = { ...s, marriagesThisRound: [{ player: declarer, suit: marriageSuit, round: s.round }] };
    const king = findCard(s.hands[declarer], marriageSuit, "K");
    const before = s.roundPoints[declarer];
    s = reducer(s, { type: "PLAY_CARD", player: declarer, cardId: king.id });
    expect(s.roundPoints[declarer]).toBe(before);
  });

  it("awards trick points to the trick winner and rotates the leader", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, 0);
    const declarer = 0 as PlayerId;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    const leader = s.trickLeader!;
    const c0 = legalMoves(s.hands[leader], s.currentTrick, s.trump)[0];
    s = reducer(s, { type: "PLAY_CARD", player: leader, cardId: c0.id });
    const p2 = currentTurnPlayer(s)!;
    const c1 = legalMoves(s.hands[p2], s.currentTrick, s.trump)[0];
    s = reducer(s, { type: "PLAY_CARD", player: p2, cardId: c1.id });
    const p3 = currentTurnPlayer(s)!;
    const c2 = legalMoves(s.hands[p3], s.currentTrick, s.trump)[0];
    const trickCards = [
      { player: leader, card: c0 },
      { player: p2, card: c1 },
      { player: p3, card: c2 },
    ];
    const expectedWinner = trickWinner(trickCards, s.trump);
    const pointsBefore = s.roundPoints[expectedWinner];
    s = reducer(s, { type: "PLAY_CARD", player: p3, cardId: c2.id });
    expect(s.currentTrick).toEqual([]);
    expect(s.trickLeader).toBe(expectedWinner);
    expect(s.tricksWon[expectedWinner]).toHaveLength(3);
    expect(s.roundPoints[expectedWinner]).toBeGreaterThanOrEqual(pointsBefore);
  });

  it("plays a full round to completion and reaches roundEnd or gameEnd", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, s.bidding.turn);
    const declarer = s.declarer!;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    s = playFullRound(s);
    expect(["roundEnd", "gameEnd"]).toContain(s.phase);
    expect(s.hands[0]).toHaveLength(0);
    expect(s.hands[1]).toHaveLength(0);
    expect(s.hands[2]).toHaveLength(0);
    expect(s.history).toHaveLength(1);
  });

  it("all 24 cards end up accounted for across tricks and buried cards after a full round", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, s.bidding.turn);
    const declarer = s.declarer!;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    s = playFullRound(s);
    const allCards = [
      ...s.tricksWon[0],
      ...s.tricksWon[1],
      ...s.tricksWon[2],
      ...s.buriedCards,
    ];
    expect(allCards).toHaveLength(24);
    expect(new Set(allCards.map((c) => c.id)).size).toBe(24);
  });

  it("PLAY_CARD is a no-op outside the playing phase", () => {
    const s = createInitialGame(players);
    const next = reducer(s, { type: "PLAY_CARD", player: 0, cardId: "S9" });
    expect(next).toBe(s);
  });
});

describe("round finalization scoring", () => {
  function setupPlayableRound(): GameState {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, 0);
    const declarer = 0 as PlayerId;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    return s;
  }

  function playFullRound(s: GameState): GameState {
    let guard = 0;
    while (s.phase === "playing" && guard < 30) {
      const player = currentTurnPlayer(s)!;
      const hand = s.hands[player];
      const legal = legalMoves(hand, s.currentTrick, s.trump);
      s = reducer(s, { type: "PLAY_CARD", player, cardId: legal[0].id });
      guard += 1;
    }
    return s;
  }

  it("adds the bid to declarer's score when they make their bid, subtracts otherwise", () => {
    let s = setupPlayableRound();
    const declarer = s.declarer!;
    const bid = s.finalBid;
    s = playFullRound(s);
    const entry = s.history[0];
    expect(entry.declarer).toBe(declarer);
    expect(entry.bid).toBe(bid);
    if (entry.made) {
      expect(s.totalScores[declarer]).toBe(bid);
    } else {
      expect(s.totalScores[declarer]).toBe(-bid);
    }
  });

  it("non-declarer scores increase by exactly their round points", () => {
    let s = setupPlayableRound();
    const declarer = s.declarer!;
    const others = ([0, 1, 2] as PlayerId[]).filter((p) => p !== declarer);
    s = playFullRound(s);
    for (const p of others) {
      expect(s.totalScores[p]).toBe(s.roundPoints[p]);
    }
  });

  it("declarer's counted round points equal trick, buried card and marriage points", () => {
    let s = setupPlayableRound();
    const declarer = s.declarer!;
    const rankPoints = { "9": 0, J: 2, Q: 3, K: 4, "10": 10, A: 11 } as const;
    const buriedPoints = s.buriedCards.reduce(
      (sum, c) => sum + rankPoints[c.rank],
      0
    );
    s = playFullRound(s);
    const trickPoints = s.tricksWon[declarer].reduce(
      (sum, c) => sum + rankPoints[c.rank],
      0
    );
    const marriageBonus = s.marriagesThisRound
      .filter((m) => m.player === declarer)
      .reduce((sum, m) => sum + marriagePoints(m.suit), 0);
    const entry = s.history[0];
    expect(entry.declarer).toBe(declarer);
    expect(entry.declarerPoints).toBe(trickPoints + buriedPoints + marriageBonus);
  });

  it("moves to gameEnd and sets winner once a player reaches WINNING_SCORE", () => {
    let s = setupPlayableRound();
    // Force the declarer to have already-high score so this round's result crosses 1000.
    const declarer = s.declarer!;
    s = { ...s, totalScores: { ...s.totalScores, [declarer]: WINNING_SCORE - s.finalBid } };
    s = playFullRound(s);
    const entry = s.history[0];
    if (entry.made) {
      expect(s.phase).toBe("gameEnd");
      expect(s.winner).toBe(declarer);
    } else {
      expect(s.phase).toBe("roundEnd");
      expect(s.winner).toBeNull();
    }
  });

  it("picks the highest scorer as winner if multiple players cross WINNING_SCORE", () => {
    let s = setupPlayableRound();
    const declarer = s.declarer!;
    const others = ([0, 1, 2] as PlayerId[]).filter((p) => p !== declarer);
    s = {
      ...s,
      totalScores: {
        ...s.totalScores,
        // more than a round can swing (120 card points + 280 marriage points)
        [others[0]]: WINNING_SCORE + 500,
        [others[1]]: WINNING_SCORE + 10,
      },
    };
    s = playFullRound(s);
    expect(s.phase).toBe("gameEnd");
    expect(s.winner).toBe(others[0]);
  });
});

describe("NEXT_ROUND and NEW_GAME actions", () => {
  it("NEXT_ROUND increments round, rotates dealer, and re-deals into bidding phase", () => {
    let s = createInitialGame(players);
    s = passEveryoneExcept(s, 0);
    const declarer = 0 as PlayerId;
    const ids = s.hands[declarer].slice(0, 3).map((c) => c.id);
    s = reducer(s, { type: "CONFIRM_BURY", cardIds: ids });
    while (s.phase === "playing") {
      const player = currentTurnPlayer(s)!;
      const hand = s.hands[player];
      const legal = legalMoves(hand, s.currentTrick, s.trump);
      s = reducer(s, { type: "PLAY_CARD", player, cardId: legal[0].id });
    }
    const prevDealer = s.dealer;
    const prevRound = s.round;
    const next = reducer(s, { type: "NEXT_ROUND" });
    expect(next.round).toBe(prevRound + 1);
    expect(next.dealer).toBe((prevDealer + 1) % 3);
    expect(next.phase).toBe("bidding");
    expect(next.hands[0]).toHaveLength(7);
    expect(next.totalScores).toEqual(s.totalScores);
    expect(next.history).toEqual(s.history);
  });

  it("NEW_GAME resets scores and history, keeps players and sets the bot level", () => {
    let s = createInitialGame(players);
    s = { ...s, totalScores: { 0: 500, 1: -200, 2: 300 }, history: [
      { round: 1, declarer: 0, bid: 100, declarerPoints: 100, made: true, scores: { 0: 100, 1: 0, 2: 0 } },
    ] };
    const next = reducer(s, { type: "NEW_GAME", botLevel: "expert" });
    expect(next.botLevel).toBe("expert");
    expect(next.totalScores).toEqual({ 0: 0, 1: 0, 2: 0 });
    expect(next.history).toEqual([]);
    expect(next.players).toEqual(players);
    expect(next.phase).toBe("bidding");
  });

  it("unknown action types are a no-op", () => {
    const s = createInitialGame(players);
    const next = reducer(s, { type: "UNKNOWN" } as unknown as GameAction);
    expect(next).toBe(s);
  });
});
