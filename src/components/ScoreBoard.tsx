"use client";

import { useTranslations } from "next-intl";
import { currentTurnPlayer } from "@/lib/game/engine";
import { WINNING_SCORE } from "@/lib/game/rules";
import { GameState, PlayerId } from "@/lib/game/types";

interface ScoreBoardProps {
  state: GameState;
  playerName: (id: PlayerId) => string;
}

export function ScoreBoard({ state, playerName }: ScoreBoardProps) {
  const t = useTranslations("score");
  const turn = currentTurnPlayer(state);

  return (
    <section
      aria-label={`${t("title")}. ${t("target", { target: WINNING_SCORE })}`}
      className="grid grid-cols-3 gap-2 sm:gap-4"
    >
      {state.players.map(({ id }) => {
        const score = state.totalScores[id];
        const progress = Math.min(Math.max(score / WINNING_SCORE, 0), 1);
        return (
          <div
            key={id}
            className={`panel p-2.5 transition sm:p-4 ${
              turn === id ? "border-amber-glow/70 bg-amber-glow/10" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-xs sm:text-sm">
              <span className="truncate font-medium">{playerName(id)}</span>
              {state.dealer === id && (
                <span className="hidden shrink-0 text-ivory/60 sm:inline">
                  {t("dealer")}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <strong className="font-display text-2xl tabular-nums sm:text-3xl">
                {score}
              </strong>
              <span className="text-xs text-ivory/70 tabular-nums">
                +{state.roundPoints[id]}
                {state.declarer === id && (
                  <span className="text-amber-glow"> / {state.finalBid}</span>
                )}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-linear-to-r from-cherry to-amber-glow transition-[width] duration-700"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
