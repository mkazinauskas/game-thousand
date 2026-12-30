import { aiChooseAction } from "./ai";
import { shuffle } from "./deck";
import {
  currentTurnPlayer,
  GameAction,
  reducer,
  winningBid,
} from "./engine";
import {
  BID_STEP,
  legalMoves,
  MIN_BID,
  nextPlayer,
  WINNING_SCORE,
} from "./rules";
import { BotLevel, Card, GameState, PlayerId } from "./types";

/** Practice rounds a bot may play in its head before each move. */
const PRACTICE_ROUNDS = { hard: 60, expert: 600 };
/** Practice rounds before raising the bid; measured: 60 gain less per raise, 600 no more. */
const RAISE_PRACTICE_ROUNDS = 200;
/** Winning the whole game is worth more than any single round. */
const GAME_WIN_VALUE = 500;

/** The move a bot of the chosen level makes, or null when nobody is to act. */
export function chooseBotAction(state: GameState): GameAction | null {
  return LEVELS[state.botLevel](state);
}

const LEVELS: Record<BotLevel, (state: GameState) => GameAction | null> = {
  easy: (state) =>
    state.phase === "playing" ? randomCard(state) : aiChooseAction(state),
  medium: (state) => raiseByPractice(state) ?? aiChooseAction(state),
  hard: (state) =>
    state.phase === "playing"
      ? bestByPractice(state, PRACTICE_ROUNDS.hard)
      : (raiseByPractice(state) ?? aiChooseAction(state)),
  expert: (state) =>
    raiseByPractice(state) ?? bestByPractice(state, PRACTICE_ROUNDS.expert),
};

function randomCard(state: GameState): GameAction | null {
  const cards = possibleActions(state);
  return cards[Math.floor(Math.random() * cards.length)] ?? null;
}

function possibleActions(state: GameState): GameAction[] {
  const player = currentTurnPlayer(state);
  if (player === null) return [];
  const hand = state.hands[player];
  if (state.phase === "bidding") {
    const next = Math.max(state.bidding.currentBid + BID_STEP, MIN_BID);
    return [
      { type: "BID", player, amount: "pass" },
      { type: "BID", player, amount: next },
    ];
  }
  if (state.phase === "burying") {
    return threeCardSets(hand).map((cards) => ({
      type: "CONFIRM_BURY",
      cardIds: cards.map((c) => c.id),
    }));
  }
  return legalMoves(hand, state.currentTrick, state.trump).map((card) => ({
    type: "PLAY_CARD",
    player,
    cardId: card.id,
  }));
}

function threeCardSets(hand: Card[]): Card[][] {
  return hand.flatMap((a, i) =>
    hand.slice(i + 1).flatMap((b, j) =>
      hand.slice(i + j + 2).map((c) => [a, b, c])
    )
  );
}

/** Tries every move on many random guesses of the hidden cards; returns the best on average. */
function bestByPractice(state: GameState, rounds: number): GameAction | null {
  const player = currentTurnPlayer(state);
  const actions = possibleActions(state);
  if (player === null || actions.length < 2) return actions[0] ?? null;

  const totals = actions.map(() => 0);
  for (let n = Math.ceil(rounds / actions.length); n > 0; n--) {
    const guess = guessHiddenCards(state, player);
    actions.forEach((action, i) => {
      totals[i] += playOutRound(reducer(guess, action), player);
    });
  }
  return actions[totals.indexOf(Math.max(...totals))];
}

/** After taking the widow: a higher bid if one is worth more on average, else null. */
function raiseByPractice(state: GameState): GameAction | null {
  const player = state.declarer;
  if (state.phase !== "burying" || player === null) return null;
  // already raised: go on to burying
  if (state.finalBid > winningBid(state.bidding)) return null;

  const points = Array.from({ length: RAISE_PRACTICE_ROUNDS }, () => {
    const end = finishRound(guessHiddenCards(state, player));
    return end.history[end.history.length - 1].declarerPoints;
  });
  const worth = (bid: number) => {
    const winsGame = state.totalScores[player] + bid >= WINNING_SCORE;
    const gain = winsGame ? bid + GAME_WIN_VALUE : bid;
    return points.reduce((sum, p) => sum + (p >= bid ? gain : -bid), 0);
  };

  let best = state.finalBid;
  for (let bid = best + BID_STEP; bid <= Math.max(...points); bid += BID_STEP) {
    if (worth(bid) > worth(best)) best = bid;
  }
  return best > state.finalBid ? { type: "SET_FINAL_BID", amount: best } : null;
}

/** Redeals every card the player cannot see, so bots never use the real hidden cards. */
function guessHiddenCards(state: GameState, player: PlayerId): GameState {
  const left = nextPlayer(player);
  const right = nextPlayer(left);
  const buriedHidden = state.declarer !== player;
  const unseen = shuffle([
    ...state.hands[left],
    ...state.hands[right],
    ...(state.phase === "bidding" ? state.widow : []),
    ...(buriedHidden ? state.buriedCards : []),
  ]);
  const hands = { ...state.hands };
  hands[left] = unseen.splice(0, hands[left].length);
  hands[right] = unseen.splice(0, hands[right].length);
  return {
    ...state,
    hands,
    widow: state.phase === "bidding" ? unseen : state.widow,
    buriedCards:
      state.phase === "playing" && buriedHidden ? unseen : state.buriedCards,
    log: [],
  };
}

/** Finishes the round with simple, sensible play by everyone. */
function finishRound(start: GameState): GameState {
  let state = start;
  for (let a = aiChooseAction(state); a; a = aiChooseAction(state)) {
    state = reducer(state, a);
  }
  return state;
}

/** Finishes the round; returns how much the player gained on the others. */
function playOutRound(start: GameState, player: PlayerId): number {
  const state = finishRound(start);
  const gain = (p: PlayerId) => state.totalScores[p] - start.totalScores[p];
  const left = nextPlayer(player);
  const ahead = gain(player) - (gain(left) + gain(nextPlayer(left))) / 2;
  if (state.winner === null) return ahead;
  return ahead + (state.winner === player ? GAME_WIN_VALUE : -GAME_WIN_VALUE);
}
