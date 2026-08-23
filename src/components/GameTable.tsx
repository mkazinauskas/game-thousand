"use client";

import { useTranslations } from "next-intl";
import { GameState, PlayerId } from "@/lib/game/types";
import { suitLabel } from "@/lib/game/rules";
import { PlayingCard } from "./PlayingCard";

interface GameTableProps {
  state: GameState;
  playerName: (id: PlayerId) => string;
}

export function GameTable({ state, playerName }: GameTableProps) {
  const t = useTranslations("playing");
  const opponents: PlayerId[] = [1, 2];

  return (
    <div className="w-full">
      <div className="flex justify-center gap-6 sm:gap-10 mb-4">
        {opponents.map((id) => {
          const playedCard = state.currentTrick.find((tc) => tc.player === id);
          const isTurn =
            state.phase === "playing" &&
            !playedCard &&
            expectedTurn(state) === id;
          return (
            <div key={id} className="flex flex-col items-center gap-2">
              <span
                className={`text-xs sm:text-sm font-medium px-2 py-0.5 rounded-full ${
                  isTurn
                    ? "bg-amber-400 text-neutral-900"
                    : "bg-white/10 text-white/80"
                }`}
              >
                {playerName(id)}
                {state.dealer === id ? " 🂠" : ""}
              </span>
              <div className="flex gap-0.5">
                {Array.from({ length: Math.min(state.hands[id].length, 7) }).map(
                  (_, i) => (
                    <div key={i} className="-ml-6 first:ml-0">
                      <PlayingCard
                        card={{ suit: "S", rank: "9", id: `back-${id}-${i}` }}
                        faceDown
                        small
                      />
                    </div>
                  )
                )}
              </div>
              {playedCard && (
                <PlayingCard card={playedCard.card} small />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2 mb-4">
        <div className="flex items-center gap-3 text-white/90 text-sm sm:text-base">
          <span className="rounded-full bg-white/10 px-3 py-1">
            {t("trump")}:{" "}
            {state.trump ? (
              <strong className="text-amber-300">
                {suitLabel(state.trump)}
              </strong>
            ) : (
              <span className="text-white/60">{t("noTrump")}</span>
            )}
          </span>
          {state.phase === "playing" && (
            <span className="rounded-full bg-white/10 px-3 py-1">
              {t("trickOf", { n: 7 - Math.ceil(totalCardsInPlay(state) / 3) + 1 })}
            </span>
          )}
        </div>
        <div className="flex gap-2 min-h-[6rem] items-center">
          {state.currentTrick
            .filter((tc) => tc.player === 0)
            .map((tc) => <PlayingCard key={tc.card.id} card={tc.card} />)}
          {state.currentTrick.length === 0 && (
            <div className="w-14 h-20 sm:w-16 sm:h-24" />
          )}
        </div>
      </div>
    </div>
  );
}

function totalCardsInPlay(state: GameState): number {
  return (
    state.hands[0].length +
    state.hands[1].length +
    state.hands[2].length +
    state.currentTrick.length
  );
}

function expectedTurn(state: GameState): PlayerId | null {
  if (state.trickLeader === null) return null;
  const n = state.currentTrick.length;
  let p = state.trickLeader;
  for (let i = 0; i < n; i++) p = ((p + 1) % 3) as PlayerId;
  return p;
}
