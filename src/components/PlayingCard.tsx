"use client";

import { useTranslations } from "next-intl";
import { Card, Rank } from "@/lib/game/types";
import { suitLabel } from "@/lib/game/rules";

const RED_SUITS = new Set(["H", "D"]);

interface PlayingCardProps {
  card: Card;
  faceDown?: boolean;
  selected?: boolean;
  disabled?: boolean;
  small?: boolean;
  onClick?: () => void;
}

export function PlayingCard({
  card,
  faceDown,
  selected,
  disabled,
  small,
  onClick,
}: PlayingCardProps) {
  const t = useTranslations("card");
  const isRed = RED_SUITS.has(card.suit);
  const sizeClasses = small
    ? "w-10 h-14 text-xs"
    : "w-14 h-20 sm:w-16 sm:h-24 text-sm sm:text-base";

  if (faceDown) {
    return (
      <div
        className={`${sizeClasses} rounded-md sm:rounded-lg border-2 border-emerald-900 bg-gradient-to-br from-emerald-700 to-emerald-900 shadow-md flex items-center justify-center`}
      >
        <div className="w-2/3 h-2/3 rounded border border-emerald-400/40" />
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className={`${sizeClasses} rounded-md sm:rounded-lg bg-white shadow-md flex flex-col items-center justify-center font-bold select-none transition-transform
        ${isRed ? "text-red-600" : "text-neutral-900"}
        ${selected ? "-translate-y-3 ring-2 ring-amber-400" : ""}
        ${onClick && !disabled ? "cursor-pointer hover:-translate-y-2 active:translate-y-0" : "cursor-default"}
        ${disabled ? "opacity-60" : ""}
      `}
    >
      <span className="leading-none">{t(`ranks.${card.rank}` as `ranks.${Rank}`)}</span>
      <span className="leading-none text-lg sm:text-xl">{suitLabel(card.suit)}</span>
    </button>
  );
}
