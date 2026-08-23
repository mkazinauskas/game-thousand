"use client";

import { useTranslations } from "next-intl";
import { GameState, PlayerId } from "@/lib/game/types";
import { Hand } from "./Hand";

interface BuryPanelProps {
  state: GameState;
  humanId: PlayerId;
  playerName: (id: PlayerId) => string;
  onToggle: (cardId: string) => void;
  onConfirm: () => void;
}

export function BuryPanel({
  state,
  humanId,
  playerName,
  onToggle,
  onConfirm,
}: BuryPanelProps) {
  const t = useTranslations("burying");
  if (state.declarer !== humanId) {
    return (
      <div className="rounded-xl bg-white/10 backdrop-blur p-4 text-center text-white/80 text-sm">
        {t("waitingFor", {
          name: state.declarer !== null ? playerName(state.declarer) : "",
        })}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white/10 backdrop-blur p-4 flex flex-col gap-3 items-center text-center">
      <h2 className="text-lg font-semibold text-white">{t("title")}</h2>
      <p className="text-white/80 text-sm max-w-md">
        {t("instructions", { amount: state.finalBid })}
      </p>
      <Hand
        cards={state.hands[humanId]}
        selected={state.buryingSelection}
        onSelect={(card) => onToggle(card.id)}
      />
      <p className="text-white/70 text-sm">
        {t("selected", { count: state.buryingSelection.length })}
      </p>
      <button
        disabled={state.buryingSelection.length !== 3}
        onClick={onConfirm}
        className="rounded-full bg-amber-400 hover:bg-amber-300 disabled:bg-white/20 disabled:text-white/40 text-neutral-900 font-semibold px-5 py-1.5 text-sm shadow"
      >
        {t("confirm")}
      </button>
    </div>
  );
}
