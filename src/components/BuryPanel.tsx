"use client";

import { useTranslations } from "next-intl";
import { GameState, PlayerId } from "@/lib/game/types";

interface BuryPanelProps {
  state: GameState;
  humanId: PlayerId;
  playerName: (id: PlayerId) => string;
  onConfirm: () => void;
}

export function BuryPanel({
  state,
  humanId,
  playerName,
  onConfirm,
}: BuryPanelProps) {
  const t = useTranslations("burying");
  if (state.declarer !== humanId) {
    return (
      <p aria-live="polite" className="text-sm text-ivory/80">
        {t("waitingFor", {
          name: state.declarer !== null ? playerName(state.declarer) : "",
        })}
      </p>
    );
  }

  return (
    <div className="flex max-w-md animate-rise flex-col items-center gap-3 text-center">
      <h2 className="font-display text-2xl font-bold sm:text-3xl">
        {t("title")}
      </h2>
      <p className="text-sm text-ivory/85">
        {t("instructions", { amount: state.finalBid })}
      </p>
      <button
        disabled={state.buryingSelection.length !== 3}
        onClick={onConfirm}
        className="btn-primary"
      >
        {t("confirm")}
      </button>
      <p aria-live="polite" className="text-xs text-ivory/70">
        {t("selected", { count: state.buryingSelection.length })}
      </p>
    </div>
  );
}
