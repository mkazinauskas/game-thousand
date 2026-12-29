"use client";

import { Card, RANK_STRENGTH } from "@/lib/game/types";
import { PlayingCard } from "./PlayingCard";

// alternate colours so neighbouring suits are easy to tell apart
const SUIT_ORDER = ["S", "H", "C", "D"];

interface HandProps {
  cards: Card[];
  playable?: (card: Card) => boolean;
  selected?: string[];
  onSelect?: (card: Card) => void;
}

export function Hand({ cards, playable, selected, onSelect }: HandProps) {
  const sorted = [...cards].sort(
    (a, b) =>
      SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit) ||
      RANK_STRENGTH[b.rank] - RANK_STRENGTH[a.rank]
  );
  const middle = (sorted.length - 1) / 2;

  return (
    <div className="flex min-h-28 justify-center px-1 pt-5 pb-3 sm:min-h-40">
      {sorted.map((card, i) => (
        // slots shrink while cards keep their width, so a full hand overlaps
        <div
          key={card.id}
          className="min-w-0 basis-17 animate-deal last:shrink-0 sm:basis-20"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div
            style={{
              transform: `rotate(${(i - middle) * 2}deg) translateY(${(i - middle) ** 2 * 0.8}px)`,
            }}
          >
            <PlayingCard
              card={card}
              disabled={playable ? !playable(card) : false}
              selected={selected?.includes(card.id)}
              onClick={onSelect ? () => onSelect(card) : undefined}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
