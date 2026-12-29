"use client";

import { useTranslations } from "next-intl";
import { GameState, PlayerId } from "@/lib/game/types";

interface RoundEndPanelProps {
  state: GameState;
  humanId: PlayerId;
  playerName: (id: PlayerId) => string;
  onContinue: () => void;
}

const CONFETTI_COLORS = ["#ffb938", "#c8203a", "#fdf8ec", "#1f7a72"];

export function RoundEndPanel({
  state,
  humanId,
  playerName,
  onContinue,
}: RoundEndPanelProps) {
  const tRound = useTranslations("roundEnd");
  const tGame = useTranslations("gameEnd");
  const last = state.history[state.history.length - 1];
  const { winner } = state;

  return (
    <>
      {/* outside the animated box, whose transform would trap fixed children */}
      {winner === humanId && <Confetti />}
      <div className="flex animate-rise flex-col items-center gap-3 text-center">
        <h2 className="font-display text-3xl font-bold sm:text-4xl">
          {winner !== null
            ? tGame("title")
            : tRound("title", { round: state.round })}
        </h2>
        <p className="text-sm text-ivory/85">
          {tRound(last.made ? "made" : "failed", {
            player: playerName(last.declarer),
            amount: last.bid,
          })}
        </p>
        {winner !== null && (
          <p className="text-lg font-semibold text-amber-glow">
            {tGame(winner === humanId ? "youWin" : "winner", {
              player: playerName(winner),
              score: state.totalScores[winner],
            })}
          </p>
        )}
        <button onClick={onContinue} className="btn-primary">
          {winner !== null ? tGame("newGame") : tRound("continue")}
        </button>
      </div>
    </>
  );
}

function Confetti() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden"
    >
      {Array.from({ length: 40 }, (_, i) => (
        <span
          key={i}
          className="absolute top-0 h-3 w-2 animate-confetti"
          style={{
            left: `${(i * 37) % 100}%`,
            backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${-((i * 13) % 32) / 10}s`,
          }}
        />
      ))}
    </div>
  );
}
