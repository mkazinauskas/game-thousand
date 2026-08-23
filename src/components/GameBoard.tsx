"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import { useTranslations } from "next-intl";
import {
  createInitialGame,
  currentTurnPlayer,
  reducer,
} from "@/lib/game/engine";
import { legalMoves } from "@/lib/game/rules";
import { aiChooseBury, aiChooseCard, aiDecideBid } from "@/lib/game/ai";
import { PlayerId, PlayerInfo } from "@/lib/game/types";
import { GameTable } from "./GameTable";
import { Hand } from "./Hand";
import { BiddingPanel } from "./BiddingPanel";
import { BuryPanel } from "./BuryPanel";
import { ScoreBoard } from "./ScoreBoard";
import { LogFeed } from "./LogFeed";
import { RulesModal } from "./RulesModal";
import { LanguageSwitcher } from "./LanguageSwitcher";

const HUMAN_ID: PlayerId = 0;
const AI_DELAY_MS = 900;

const PLAYERS: PlayerInfo[] = [
  { id: 0, name: "you", isHuman: true },
  { id: 1, name: "bot1", isHuman: false },
  { id: 2, name: "bot2", isHuman: false },
];

export function GameBoard() {
  const t = useTranslations("app");
  const tPlayers = useTranslations("players");
  const tRoundEnd = useTranslations("roundEnd");
  const tGameEnd = useTranslations("gameEnd");
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    createInitialGame(PLAYERS)
  );
  const [showRules, setShowRules] = useState(false);

  const playerName = useMemo(
    () => (id: PlayerId) => tPlayers(PLAYERS[id].name as "you" | "bot1" | "bot2"),
    [tPlayers]
  );

  useEffect(() => {
    const turn = currentTurnPlayer(state);
    if (turn === null || PLAYERS[turn].isHuman) return;

    const timer = setTimeout(() => {
      if (state.phase === "bidding") {
        const decision = aiDecideBid(state.hands[turn], state.bidding.currentBid, false);
        dispatch({ type: "BID", player: turn, amount: decision });
      } else if (state.phase === "burying" && state.declarer === turn) {
        const bury = aiChooseBury(state.hands[turn], state.trump);
        dispatch({ type: "CONFIRM_BURY", cardIds: bury.map((c) => c.id) });
      } else if (state.phase === "playing") {
        const marriageSuits = state.marriagesThisRound.map((m) => m.suit);
        const card = aiChooseCard(
          state.hands[turn],
          state.currentTrick,
          state.trump,
          marriageSuits
        );
        dispatch({ type: "PLAY_CARD", player: turn, cardId: card.id });
      }
    }, AI_DELAY_MS);

    return () => clearTimeout(timer);
  }, [state]);

  const humanLegalMoves = useMemo(() => {
    if (state.phase !== "playing" || currentTurnPlayer(state) !== HUMAN_ID) {
      return [];
    }
    return legalMoves(state.hands[HUMAN_ID], state.currentTrick, state.trump);
  }, [state]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 flex flex-col">
      <header className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:px-6">
        <div>
          <h1 className="text-white text-lg sm:text-2xl font-bold leading-tight">
            {t("title")}
          </h1>
          <p className="text-white/50 text-xs sm:text-sm">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowRules(true)}
            className="rounded-full bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm px-3 py-1.5 whitespace-nowrap"
          >
            {t("howToPlay")}
          </button>
          <button
            onClick={() => dispatch({ type: "NEW_GAME" })}
            className="rounded-full bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm px-3 py-1.5 whitespace-nowrap"
          >
            {t("newGame")}
          </button>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-4 px-4 pb-6 sm:px-6 max-w-3xl mx-auto w-full">
        <ScoreBoard state={state} playerName={playerName} />

        <GameTable state={state} playerName={playerName} />

        {state.phase === "bidding" && (
          <BiddingPanel
            state={state}
            humanId={HUMAN_ID}
            playerName={playerName}
            onBid={(amount) =>
              dispatch({ type: "BID", player: HUMAN_ID, amount })
            }
          />
        )}

        {state.phase === "burying" && (
          <BuryPanel
            state={state}
            humanId={HUMAN_ID}
            playerName={playerName}
            onToggle={(cardId) => dispatch({ type: "TOGGLE_BURY_CARD", cardId })}
            onConfirm={() =>
              dispatch({
                type: "CONFIRM_BURY",
                cardIds: state.buryingSelection,
              })
            }
          />
        )}

        {(state.phase === "roundEnd" || state.phase === "gameEnd") && (
          <div className="rounded-xl bg-white/10 backdrop-blur p-4 flex flex-col gap-3 items-center text-center">
            <h2 className="text-lg font-semibold text-white">
              {state.phase === "gameEnd"
                ? tGameEnd("title")
                : tRoundEnd("title", { round: state.round })}
            </h2>
            {state.history.length > 0 && (
              <p className="text-white/80 text-sm">
                {(() => {
                  const last = state.history[state.history.length - 1];
                  return last.made
                    ? tRoundEnd("made", {
                        player: playerName(last.declarer),
                        amount: last.bid,
                      })
                    : tRoundEnd("failed", {
                        player: playerName(last.declarer),
                        amount: last.bid,
                      });
                })()}
              </p>
            )}
            {state.phase === "gameEnd" && state.winner !== null && (
              <p className="text-amber-300 font-semibold">
                {tGameEnd("winner", {
                  player: playerName(state.winner),
                  score: state.totalScores[state.winner],
                })}
              </p>
            )}
            <button
              onClick={() =>
                dispatch({
                  type: state.phase === "gameEnd" ? "NEW_GAME" : "NEXT_ROUND",
                })
              }
              className="rounded-full bg-amber-400 hover:bg-amber-300 text-neutral-900 font-semibold px-5 py-1.5 text-sm shadow"
            >
              {state.phase === "gameEnd"
                ? tGameEnd("newGame")
                : tRoundEnd("continue")}
            </button>
          </div>
        )}

        {state.phase !== "burying" && (
          <div className="mt-auto pt-2">
            <Hand
              cards={state.hands[HUMAN_ID]}
              playable={
                state.phase === "playing"
                  ? (card) => humanLegalMoves.some((c) => c.id === card.id)
                  : undefined
              }
              onSelect={
                state.phase === "playing" && humanLegalMoves.length > 0
                  ? (card) =>
                      dispatch({
                        type: "PLAY_CARD",
                        player: HUMAN_ID,
                        cardId: card.id,
                      })
                  : undefined
              }
            />
          </div>
        )}

        <LogFeed entries={state.log} playerName={playerName} />
      </main>

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
