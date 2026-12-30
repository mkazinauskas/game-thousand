"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import icon from "@/app/icon.svg";
import {
  createInitialGame,
  currentTurnPlayer,
  reducer,
} from "@/lib/game/engine";
import { legalMoves } from "@/lib/game/rules";
import { chooseBotAction } from "@/lib/game/bots";
import { Card, GameState, PlayerId, PlayerInfo } from "@/lib/game/types";
import { GameTable } from "./GameTable";
import { Hand } from "./Hand";
import { BiddingPanel } from "./BiddingPanel";
import { BuryPanel } from "./BuryPanel";
import { RoundEndPanel } from "./RoundEndPanel";
import { ScoreBoard } from "./ScoreBoard";
import { LogFeed } from "./LogFeed";
import { RulesModal } from "./RulesModal";
import { NewGameModal } from "./NewGameModal";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { TextSizeSwitcher } from "./TextSizeSwitcher";

const HUMAN_ID: PlayerId = 0;
const AI_DELAY_MS = 900;

const PLAYERS: PlayerInfo[] = [
  { id: 0, name: "you", isHuman: true },
  { id: 1, name: "bot1", isHuman: false },
  { id: 2, name: "bot2", isHuman: false },
];

// switching language remounts the page; kept here, the game carries on
let kept: { state: GameState; choosingLevel: boolean } | undefined;

export function GameBoard() {
  const t = useTranslations("app");
  const tPlayers = useTranslations("players");
  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    () => kept?.state ?? createInitialGame(PLAYERS)
  );
  const [showRules, setShowRules] = useState(false);
  // open on the first visit too, so the first game also gets a chosen level
  const [choosingLevel, setChoosingLevel] = useState(
    kept?.choosingLevel ?? true
  );

  useEffect(() => {
    kept = { state, choosingLevel };
  }, [state, choosingLevel]);

  const playerName = useMemo(
    () => (id: PlayerId) => tPlayers(PLAYERS[id].name as "you" | "bot1" | "bot2"),
    [tPlayers]
  );

  useEffect(() => {
    if (choosingLevel) return;
    const turn = currentTurnPlayer(state);
    if (turn === null || PLAYERS[turn].isHuman) return;

    const timer = setTimeout(() => {
      const action = chooseBotAction(state);
      if (action) dispatch(action);
    }, AI_DELAY_MS);

    return () => clearTimeout(timer);
  }, [state, choosingLevel]);

  const isHumanTurn = currentTurnPlayer(state) === HUMAN_ID;
  const humanLegalMoves = legalMoves(
    state.hands[HUMAN_ID],
    state.currentTrick,
    state.trump
  );

  let selectCard: ((card: Card) => void) | undefined;
  if (isHumanTurn && state.phase === "burying") {
    selectCard = (card) =>
      dispatch({ type: "TOGGLE_BURY_CARD", cardId: card.id });
  } else if (isHumanTurn && state.phase === "playing") {
    selectCard = (card) =>
      dispatch({ type: "PLAY_CARD", player: HUMAN_ID, cardId: card.id });
  }

  return (
    <div className="mx-auto flex w-full flex-1 max-w-5xl flex-col gap-3 overflow-x-clip px-3 py-3 sm:gap-4 sm:px-6 sm:py-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Image src={icon} alt="" unoptimized className="size-9 sm:size-14" />
          <div>
            <h1 className="font-display text-2xl leading-tight font-bold text-amber-glow sm:text-4xl">
              {t("title")}
            </h1>
            <p className="hidden text-sm text-ivory/70 sm:block">
              {t("subtitle")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setShowRules(true)} className="btn-ghost">
            {t("howToPlay")}
          </button>
          <button onClick={() => setChoosingLevel(true)} className="btn-ghost">
            {t("newGame")}
          </button>
          <TextSizeSwitcher />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-3 sm:gap-4">
        <ScoreBoard state={state} playerName={playerName} />

        <GameTable state={state} humanId={HUMAN_ID} playerName={playerName}>
          {state.phase === "bidding" ? (
            <BiddingPanel
              state={state}
              humanId={HUMAN_ID}
              playerName={playerName}
              onBid={(amount) =>
                dispatch({ type: "BID", player: HUMAN_ID, amount })
              }
            />
          ) : state.phase === "burying" ? (
            <BuryPanel
              state={state}
              humanId={HUMAN_ID}
              playerName={playerName}
              onBidChange={(amount) =>
                dispatch({ type: "SET_FINAL_BID", amount })
              }
              onConfirm={() =>
                dispatch({
                  type: "CONFIRM_BURY",
                  cardIds: state.buryingSelection,
                })
              }
            />
          ) : state.phase === "playing" ? undefined : (
            <RoundEndPanel
              state={state}
              humanId={HUMAN_ID}
              playerName={playerName}
              onContinue={() =>
                state.phase === "gameEnd"
                  ? setChoosingLevel(true)
                  : dispatch({ type: "NEXT_ROUND" })
              }
            />
          )}
        </GameTable>

        <Hand
          key={state.round}
          cards={state.hands[HUMAN_ID]}
          playable={
            isHumanTurn && state.phase === "playing"
              ? (card) => humanLegalMoves.includes(card)
              : undefined
          }
          selected={state.buryingSelection}
          onSelect={selectCard}
        />

        <LogFeed entries={state.log} playerName={playerName} />
      </main>

      {choosingLevel && (
        <NewGameModal
          current={state.botLevel}
          onChoose={(botLevel) => {
            dispatch({ type: "NEW_GAME", botLevel });
            setChoosingLevel(false);
          }}
          onClose={() => setChoosingLevel(false)}
        />
      )}
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
