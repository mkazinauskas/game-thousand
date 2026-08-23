"use client";

import { useTranslations } from "next-intl";
import { GameState, PlayerId } from "@/lib/game/types";
import { WINNING_SCORE } from "@/lib/game/rules";

interface ScoreBoardProps {
  state: GameState;
  playerName: (id: PlayerId) => string;
}

export function ScoreBoard({ state, playerName }: ScoreBoardProps) {
  const t = useTranslations("score");
  const players: PlayerId[] = [0, 1, 2];

  return (
    <div className="rounded-xl bg-white/10 backdrop-blur p-3 sm:p-4 text-white">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm sm:text-base font-semibold">{t("title")}</h2>
        <span className="text-xs text-white/60">
          {t("target", { target: WINNING_SCORE })}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {players.map((id) => (
          <div
            key={id}
            className={`rounded-lg p-2 ${
              state.declarer === id ? "bg-amber-400/20" : "bg-white/5"
            }`}
          >
            <div className="text-xs sm:text-sm font-medium truncate">
              {playerName(id)}
              {state.dealer === id && (
                <span className="ml-1 text-white/50">•D</span>
              )}
            </div>
            <div className="text-lg sm:text-xl font-bold tabular-nums">
              {state.totalScores[id]}
            </div>
            <div className="text-[10px] sm:text-xs text-white/50">
              {t("round")}: {state.roundPoints[id]}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
