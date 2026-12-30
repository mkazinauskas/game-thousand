import { createDeck, deal } from "./deck";
import {
  BID_STEP,
  hasMarriage,
  legalMoves,
  marriagePoints,
  MIN_BID,
  nextPlayer,
  trickValue,
  trickWinner,
  WINNING_SCORE,
} from "./rules";
import {
  BidState,
  BotLevel,
  GamePhase,
  GameState,
  LogEntry,
  PlayerId,
  PlayerInfo,
  RANK_POINTS,
  RoundLogEntry,
} from "./types";

let logCounter = 0;
function makeLog(key: string, params?: Record<string, string | number>): LogEntry {
  logCounter += 1;
  return { id: `log-${logCounter}`, key, params };
}

function dealNewRound(state: GameState): GameState {
  const { hands, widow } = deal(createDeck());
  const startBidder = nextPlayer(state.dealer);
  const bidding: BidState = {
    currentBid: 0,
    highBidder: null,
    passed: { 0: false, 1: false, 2: false },
    turn: startBidder,
  };
  return {
    ...state,
    phase: "bidding",
    hands: { 0: hands[0], 1: hands[1], 2: hands[2] },
    widow,
    buriedCards: [],
    bidding,
    declarer: null,
    finalBid: 0,
    trump: null,
    marriagesThisRound: [],
    trickLeader: null,
    currentTrick: [],
    lastTrick: [],
    tricksWon: { 0: [], 1: [], 2: [] },
    roundPoints: { 0: 0, 1: 0, 2: 0 },
    buryingSelection: [],
    log: [
      makeLog("roundDealt", { round: state.round }),
      makeLog("playerTurnToBid", { player: startBidder }),
    ],
  };
}

export function createInitialGame(
  players: PlayerInfo[],
  botLevel: BotLevel = "medium"
): GameState {
  const base: GameState = {
    players,
    botLevel,
    dealer: 0,
    round: 1,
    phase: "bidding",
    hands: { 0: [], 1: [], 2: [] },
    widow: [],
    buriedCards: [],
    bidding: {
      currentBid: 0,
      highBidder: null,
      passed: { 0: false, 1: false, 2: false },
      turn: 0,
    },
    declarer: null,
    finalBid: 0,
    trump: null,
    marriagesThisRound: [],
    trickLeader: null,
    currentTrick: [],
    lastTrick: [],
    tricksWon: { 0: [], 1: [], 2: [] },
    roundPoints: { 0: 0, 1: 0, 2: 0 },
    totalScores: { 0: 0, 1: 0, 2: 0 },
    buryingSelection: [],
    history: [],
    winner: null,
    log: [],
  };
  return dealNewRound(base);
}

function activeBidders(bidding: BidState): PlayerId[] {
  return ([0, 1, 2] as PlayerId[]).filter((p) => !bidding.passed[p]);
}

function nextActiveBidder(bidding: BidState, from: PlayerId): PlayerId {
  let p = nextPlayer(from);
  let guard = 0;
  while (bidding.passed[p] && guard < 6) {
    p = nextPlayer(p);
    guard += 1;
  }
  return p;
}

/** The bid that won the auction; the declarer may raise it but never go below it. */
export function winningBid(bidding: BidState): number {
  return bidding.currentBid || MIN_BID;
}

export type GameAction =
  | { type: "BID"; player: PlayerId; amount: number | "pass" }
  | { type: "SET_FINAL_BID"; amount: number }
  | { type: "TOGGLE_BURY_CARD"; cardId: string }
  | { type: "CONFIRM_BURY"; cardIds: string[] }
  | { type: "PLAY_CARD"; player: PlayerId; cardId: string }
  | { type: "NEXT_ROUND" }
  | { type: "NEW_GAME"; botLevel: BotLevel };

export function reducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "BID":
      return applyBid(state, action.player, action.amount);
    case "SET_FINAL_BID":
      return setFinalBid(state, action.amount);
    case "TOGGLE_BURY_CARD":
      return toggleBuryCard(state, action.cardId);
    case "CONFIRM_BURY":
      return confirmBury(state, action.cardIds);
    case "PLAY_CARD":
      return playCard(state, action.player, action.cardId);
    case "NEXT_ROUND":
      return dealNewRound({
        ...state,
        round: state.round + 1,
        dealer: nextPlayer(state.dealer),
      });
    case "NEW_GAME":
      return createInitialGame(state.players, action.botLevel);
    default:
      return state;
  }
}

function applyBid(
  state: GameState,
  player: PlayerId,
  amount: number | "pass"
): GameState {
  if (state.phase !== "bidding" || state.bidding.turn !== player) return state;
  const isSoleActive = activeBidders(state.bidding).length === 1;
  if (amount === "pass" && isSoleActive) return state;
  if (amount !== "pass") {
    const floor = state.bidding.currentBid > 0 ? state.bidding.currentBid : MIN_BID - BID_STEP;
    if (amount <= floor || amount % BID_STEP !== 0) return state;
  }
  const bidding = { ...state.bidding, passed: { ...state.bidding.passed } };
  const log = [...state.log];

  if (amount === "pass") {
    bidding.passed[player] = true;
    log.push(makeLog("bidPassed", { player }));
  } else {
    bidding.currentBid = amount;
    bidding.highBidder = player;
    log.push(makeLog("bidRaised", { player, amount }));
  }

  const active = activeBidders(bidding);

  if (active.length === 1) {
    const declarer = active[0];
    const finalBid = winningBid(bidding);
    log.push(makeLog("bidWon", { player: declarer, amount: finalBid }));
    return {
      ...state,
      bidding,
      phase: "burying" as GamePhase,
      declarer,
      finalBid,
      hands: {
        ...state.hands,
        [declarer]: [...state.hands[declarer], ...state.widow],
      },
      log,
    };
  }

  bidding.turn = nextActiveBidder(bidding, player);
  return { ...state, bidding, log };
}

function setFinalBid(state: GameState, amount: number): GameState {
  if (state.phase !== "burying") return state;
  if (amount < winningBid(state.bidding) || amount % BID_STEP !== 0) return state;
  return { ...state, finalBid: amount };
}

function toggleBuryCard(state: GameState, cardId: string): GameState {
  if (state.phase !== "burying") return state;
  const selected = state.buryingSelection.includes(cardId)
    ? state.buryingSelection.filter((id) => id !== cardId)
    : [...state.buryingSelection, cardId];
  return { ...state, buryingSelection: selected.slice(-3) };
}

function confirmBury(state: GameState, cardIds: string[]): GameState {
  if (state.phase !== "burying" || state.declarer === null) return state;
  if (cardIds.length !== 3) return state;
  const declarer = state.declarer;
  const hand = state.hands[declarer];
  const buried = hand.filter((c) => cardIds.includes(c.id));
  if (buried.length !== 3) return state;
  const remaining = hand.filter((c) => !cardIds.includes(c.id));
  const log = [...state.log];
  if (state.finalBid > winningBid(state.bidding)) {
    log.push(makeLog("bidRaised", { player: declarer, amount: state.finalBid }));
  }
  log.push(makeLog("roundPlayBegins", { player: declarer }));

  return {
    ...state,
    phase: "playing",
    hands: { ...state.hands, [declarer]: remaining },
    buriedCards: buried,
    buryingSelection: [],
    trickLeader: declarer,
    currentTrick: [],
    log,
  };
}

function playCard(state: GameState, player: PlayerId, cardId: string): GameState {
  if (state.phase !== "playing") return state;
  if (state.trickLeader === null) return state;
  const expectedTurn =
    state.currentTrick.length === 0
      ? state.trickLeader
      : nthPlayerFromLeader(state.trickLeader, state.currentTrick.length);
  if (expectedTurn !== player) return state;

  const hand = state.hands[player];
  const card = hand.find((c) => c.id === cardId);
  if (!card) return state;

  const legal = legalMoves(hand, state.currentTrick, state.trump);
  if (!legal.some((c) => c.id === cardId)) return state;

  let trump = state.trump;
  let roundPoints = state.roundPoints;
  let marriagesThisRound = state.marriagesThisRound;
  let log = state.log;

  const isLeading = state.currentTrick.length === 0;
  if (isLeading && (card.rank === "K" || card.rank === "Q")) {
    const alreadyDeclared = marriagesThisRound.some(
      (m) => m.suit === card.suit
    );
    if (!alreadyDeclared && hasMarriage(hand, card.suit)) {
      trump = card.suit;
      const bonus = marriagePoints(card.suit);
      roundPoints = { ...roundPoints, [player]: roundPoints[player] + bonus };
      marriagesThisRound = [
        ...marriagesThisRound,
        { player, suit: card.suit, round: state.round },
      ];
      log = [...log, makeLog("marriageDeclared", { player, suit: card.suit, amount: bonus })];
    }
  }

  const newHand = hand.filter((c) => c.id !== cardId);
  const currentTrick = [...state.currentTrick, { player, card }];
  log = [...log, makeLog("cardPlayed", { player })];

  let nextState: GameState = {
    ...state,
    hands: { ...state.hands, [player]: newHand },
    currentTrick,
    trump,
    roundPoints,
    marriagesThisRound,
    log,
  };

  if (currentTrick.length < 3) {
    return nextState;
  }

  const winner = trickWinner(currentTrick, trump);
  const points = trickValue(currentTrick);
  nextState = {
    ...nextState,
    roundPoints: {
      ...nextState.roundPoints,
      [winner]: nextState.roundPoints[winner] + points,
    },
    tricksWon: {
      ...nextState.tricksWon,
      [winner]: [...nextState.tricksWon[winner], ...currentTrick.map((tc) => tc.card)],
    },
    currentTrick: [],
    lastTrick: currentTrick,
    trickLeader: winner,
    log: [...nextState.log, makeLog("trickWon", { player: winner, amount: points })],
  };

  const handsEmpty = ([0, 1, 2] as PlayerId[]).every(
    (p) => nextState.hands[p].length === 0
  );
  if (!handsEmpty) {
    return nextState;
  }

  return finalizeRound(nextState);
}

function nthPlayerFromLeader(leader: PlayerId, n: number): PlayerId {
  let p = leader;
  for (let i = 0; i < n; i++) p = nextPlayer(p);
  return p;
}

export function currentTurnPlayer(state: GameState): PlayerId | null {
  if (state.phase === "bidding") return state.bidding.turn;
  if (state.phase === "burying") return state.declarer;
  if (state.phase === "playing" && state.trickLeader !== null) {
    return state.currentTrick.length === 0
      ? state.trickLeader
      : nthPlayerFromLeader(state.trickLeader, state.currentTrick.length);
  }
  return null;
}

function finalizeRound(state: GameState): GameState {
  if (state.declarer === null) return state;
  const declarer = state.declarer;
  const buriedPoints = state.buriedCards.reduce(
    (sum, c) => sum + RANK_POINTS[c.rank],
    0
  );
  const declarerRoundPoints = state.roundPoints[declarer] + buriedPoints;
  const made = declarerRoundPoints >= state.finalBid;

  const totalScores = { ...state.totalScores };
  totalScores[declarer] += made ? state.finalBid : -state.finalBid;
  for (const p of [0, 1, 2] as PlayerId[]) {
    if (p === declarer) continue;
    totalScores[p] += state.roundPoints[p];
  }

  const historyEntry: RoundLogEntry = {
    round: state.round,
    declarer,
    bid: state.finalBid,
    declarerPoints: declarerRoundPoints,
    made,
    scores: { ...totalScores },
  };

  const winners = ([0, 1, 2] as PlayerId[]).filter(
    (p) => totalScores[p] >= WINNING_SCORE
  );
  const gameOver = winners.length > 0;
  const winner = gameOver
    ? winners.reduce((best, p) => (totalScores[p] > totalScores[best] ? p : best))
    : null;

  return {
    ...state,
    roundPoints: { ...state.roundPoints, [declarer]: declarerRoundPoints },
    totalScores,
    history: [...state.history, historyEntry],
    phase: gameOver ? "gameEnd" : "roundEnd",
    winner,
    log: [
      ...state.log,
      makeLog(made ? "roundMade" : "roundFailed", {
        player: declarer,
        amount: state.finalBid,
        points: declarerRoundPoints,
      }),
    ],
  };
}
