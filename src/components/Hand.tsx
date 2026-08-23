"use client";

import { Card } from "@/lib/game/types";
import { PlayingCard } from "./PlayingCard";

interface HandProps {
  cards: Card[];
  playable?: (card: Card) => boolean;
  selected?: string[];
  onSelect?: (card: Card) => void;
}

export function Hand({ cards, playable, selected, onSelect }: HandProps) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
      {cards.map((card) => {
        const isPlayable = playable ? playable(card) : Boolean(onSelect);
        return (
          <PlayingCard
            key={card.id}
            card={card}
            disabled={!isPlayable}
            selected={selected?.includes(card.id)}
            onClick={onSelect ? () => onSelect(card) : undefined}
          />
        );
      })}
    </div>
  );
}
