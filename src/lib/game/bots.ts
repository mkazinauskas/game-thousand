import { aiChooseAction } from "./ai";
import { shuffle } from "./deck";
import { currentTurnPlayer, GameAction, reducer } from "./engine";
import { BID_STEP, legalMoves, MIN_BID, nextPlayer } from "./rules";
import { BotLevel, Card, GameState, PlayerId } from "./types";

/** Practice rounds a bot may play in its head before each move. */
const PRACTICE_ROUNDS = { hard: 60, expert: 600 };
/** Winning the whole game is worth more than any single round. */
const GAME_WIN_VALUE = 500;

/** The move a bot of the chosen level makes, or null when nobody is to act. */
export function chooseBotAction(state: GameState): GameAction | null {
  return LEVELS[state.botLevel](state);
}

const LEVELS: Record<BotLevel, (state: GameState) => GameAction | null> = {
  easy: (state) =>
    state.phase === "playing" ? randomCard(state) : aiChooseAction(state),
  medium: aiChooseAction,
  hard: (state) =>
    state.phase === "playing"
      ? bestByPractice(state, PRACTICE_ROUNDS.hard)
      : aiChooseAction(state),
  expert: (state) => bestByPractice(state, PRACTICE_ROUNDS.expert),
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

/** Finishes the round with medium play; returns how much the player gained on the others. */
function playOutRound(start: GameState, player: PlayerId): number {
  let state = start;
  for (let a = aiChooseAction(state); a; a = aiChooseAction(state)) {
    state = reducer(state, a);
  }
  const gain = (p: PlayerId) => state.totalScores[p] - start.totalScores[p];
  const left = nextPlayer(player);
  const ahead = gain(player) - (gain(left) + gain(nextPlayer(left))) / 2;
  if (state.winner === null) return ahead;
  return ahead + (state.winner === player ? GAME_WIN_VALUE : -GAME_WIN_VALUE);
}
