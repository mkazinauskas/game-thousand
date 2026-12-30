"use client";

import { useTranslations } from "next-intl";
import { Card } from "@/lib/game/types";
import { suitLabel } from "@/lib/game/rules";
import { CourtPicture, hasPicture } from "./CourtPicture";

const RED_SUITS = new Set(["H", "D"]);

interface PlayingCardProps {
  card: Card;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export function PlayingCard({
  card,
  selected,
  disabled,
  onClick,
}: PlayingCardProps) {
  const t = useTranslations("card");
  const rank = t(`ranks.${card.rank}`);
  const suit = suitLabel(card.suit);
  const picture = hasPicture(card.rank);
  const canPlay = Boolean(onClick) && !disabled;

  return (
    <button
      type="button"
      disabled={!canPlay}
      onClick={onClick}
      aria-label={`${rank} ${t(card.suit)}`}
      aria-pressed={selected}
      className={`relative h-24 w-16 shrink-0 rounded-lg bg-linear-to-br from-white to-ivory font-display font-bold shadow-lg shadow-black/40 transition duration-200 select-none sm:h-32 sm:w-22 sm:rounded-xl
        ${RED_SUITS.has(card.suit) ? "text-cherry" : "text-night"}
        ${selected ? "-translate-y-5 ring-4 ring-amber-glow" : "ring-1 ring-black/10"}
        ${canPlay ? "cursor-pointer hover:-translate-y-4 hover:shadow-2xl" : ""}
        ${disabled ? "brightness-60" : ""}
      `}
    >
      {picture && <CourtPicture rank={card.rank} />}
      <span className="absolute top-1 left-1.5 flex flex-col items-center text-base leading-none sm:top-2 sm:left-2 sm:text-xl">
        {rank}
        <span
          className={picture ? "text-xl sm:text-3xl" : "text-sm sm:text-base"}
        >
          {suit}
        </span>
      </span>
      {!picture && (
        <span className="absolute right-1.5 bottom-1.5 text-3xl leading-none sm:right-2.5 sm:bottom-2.5 sm:text-5xl">
          {suit}
        </span>
      )}
    </button>
  );
}

// sized in px: there is nothing to read, and two fans must fit a phone at any text size
export function CardBack() {
  return (
    <div className="card-back h-[56px] w-[40px] shrink-0 rounded-md border-2 border-ivory shadow-md shadow-black/40 sm:h-[72px] sm:w-[48px]" />
  );
}
