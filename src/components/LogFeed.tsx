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
  const lines = entries
    .slice(-12)
    .reverse()
    .map((entry) => {
      const params: Record<string, string | number> = { ...entry.params };
      if (typeof params.player === "number") {
        params.player = playerName(params.player as PlayerId);
      }
      if (typeof params.suit === "string") {
        params.suit = suitLabel(params.suit as Suit);
      }
      return {
        id: entry.id,
        text: t(entry.key as Parameters<typeof t>[0], params),
      };
    });

  return (
    <details className="panel px-4 py-2.5 text-xs text-ivory/80 sm:text-sm">
      <summary className="cursor-pointer">
        <span className="font-medium text-ivory">{t("title")}:</span>{" "}
        {lines[0]?.text}
      </summary>
      <ul className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto">
        {lines.slice(1).map((line) => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ul>
    </details>
  );
}
