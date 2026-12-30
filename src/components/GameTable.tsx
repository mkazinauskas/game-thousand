"use client";

import { CSSProperties, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { currentTurnPlayer } from "@/lib/game/engine";
import { suitLabel, trickWinner } from "@/lib/game/rules";
import { GameState, PlayerId } from "@/lib/game/types";
import { CardBack, PlayingCard } from "./PlayingCard";

interface GameTableProps {
  state: GameState;
  humanId: PlayerId;
  playerName: (id: PlayerId) => string;
  /** Shown in the middle of the table instead of the trick. */
  children?: ReactNode;
}

/** Where each player's card lands, and the direction it slides in from. */
const TRICK_SPOTS: Record<
  PlayerId,
  { className: string; style: CSSProperties }
> = {
  0: {
    className: "top-14 left-1/2 -translate-x-1/2 z-10 sm:top-16",
    style: { "--from-y": "10rem" } as CSSProperties,
  },
  1: {
    className: "top-0 left-0 -rotate-8",
    style: { "--from-x": "-10rem" } as CSSProperties,
  },
  2: {
    className: "top-0 right-0 rotate-8",
    style: { "--from-x": "10rem" } as CSSProperties,
  },
};

export function GameTable({
  state,
  humanId,
  playerName,
  children,
}: GameTableProps) {
  const t = useTranslations("playing");
  const turn = currentTurnPlayer(state);
  const trickDone = state.currentTrick.length === 0;
  const trick = trickDone ? state.lastTrick : state.currentTrick;
  const winner =
    trickDone && trick.length > 0 ? trickWinner(trick, state.trump) : null;
  const cardsWon = Object.values(state.tricksWon).flat().length;

  return (
    <section className="table-felt relative flex flex-1 flex-col rounded-[2.5rem] p-5 sm:rounded-[4rem] sm:p-8">
      <div className="flex justify-between gap-2">
        {([1, 2] as PlayerId[]).map((id) => (
          <div key={id} className="flex flex-col items-center gap-2">
            <div className="flex h-[56px] -space-x-[28px] sm:h-[72px] sm:-space-x-[32px]">
              {state.hands[id].map((card) => (
                <CardBack key={card.id} />
              ))}
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium sm:text-sm ${
                turn === id
                  ? "animate-turn bg-amber-glow text-night"
                  : "bg-night/50 text-ivory/80"
              }`}
            >
              {playerName(id)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex min-h-60 flex-1 flex-col items-center justify-center gap-4 py-2 sm:-mt-18">
        {children ?? (
          <>
            <div className="relative h-40 w-52 max-w-full sm:h-48 sm:w-72">
              {trick.map(({ player, card }) => (
                <div
                  key={card.id}
                  className={`absolute ${TRICK_SPOTS[player].className}`}
                >
                  <div
                    className="animate-play"
                    style={TRICK_SPOTS[player].style}
                  >
                    <div
                      className={`rounded-xl transition duration-300 ${
                        winner === null
                          ? ""
                          : winner === player
                            ? "ring-4 ring-amber-glow"
                            : "opacity-50"
                      }`}
                    >
                      <PlayingCard card={card} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p aria-live="polite" className="text-sm font-medium text-ivory/90">
              {turn === humanId
                ? t("yourTurn")
                : turn !== null && t("waitingFor", { name: playerName(turn) })}
            </p>
          </>
        )}
      </div>

      {state.phase === "playing" && (
        <div className="flex justify-between text-xs text-ivory/80 sm:text-sm">
          <span className="flex items-center gap-2 rounded-full bg-night/50 px-3 py-1">
            {state.trump ? (
              <>
                {t("trump")}
                <strong
                  key={state.trump}
                  className="animate-rise text-xl leading-none text-amber-glow"
                >
                  {suitLabel(state.trump)}
                </strong>
              </>
            ) : (
              t("noTrump")
            )}
          </span>
          <span className="rounded-full bg-night/50 px-3 py-1">
            {t("trickOf", { n: cardsWon / 3 + 1 })}
          </span>
        </div>
      )}
    </section>
  );
}
