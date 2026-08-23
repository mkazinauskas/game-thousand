"use client";

import { useTranslations } from "next-intl";
import { LogEntry, PlayerId, Suit } from "@/lib/game/types";
import { suitLabel } from "@/lib/game/rules";

interface LogFeedProps {
  entries: LogEntry[];
  playerName: (id: PlayerId) => string;
}

export function LogFeed({ entries, playerName }: LogFeedProps) {
  const t = useTranslations("log");
  const recent = entries.slice(-8).reverse();

  return (
    <div className="rounded-xl bg-black/20 backdrop-blur p-3 sm:p-4 text-white/80 text-xs sm:text-sm max-h-40 overflow-y-auto">
      <ul className="flex flex-col gap-1">
        {recent.map((entry) => {
          const params: Record<string, string | number> = {
            ...entry.params,
          };
          if (typeof params.player === "number") {
            params.player = playerName(params.player as PlayerId);
          }
          if (typeof params.suit === "string") {
            params.suit = suitLabel(params.suit as Suit);
          }
          return (
            <li key={entry.id}>
              {t(entry.key as Parameters<typeof t>[0], params)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
