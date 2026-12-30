"use client";

import { useTranslations } from "next-intl";
import { winningBid } from "@/lib/game/engine";
import { BID_STEP } from "@/lib/game/rules";
import { GameState, PlayerId } from "@/lib/game/types";

interface BuryPanelProps {
  state: GameState;
  humanId: PlayerId;
  playerName: (id: PlayerId) => string;
  onBidChange: (amount: number) => void;
  onConfirm: () => void;
}

export function BuryPanel({
  state,
  humanId,
  playerName,
  onBidChange,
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

  const wonAt = winningBid(state.bidding);

  return (
    <div className="flex max-w-md animate-rise flex-col items-center gap-3 text-center">
      <h2 className="font-display text-2xl font-bold sm:text-3xl">
        {t("title")}
      </h2>
      <p className="text-sm text-ivory/85">
        {t("instructions", { amount: wonAt })}
      </p>
      <div role="group" aria-label={t("yourBid")}>
        <p className="text-sm font-medium text-ivory/80">{t("yourBid")}</p>
        <div className="flex items-center gap-4">
          <button
            aria-label={t("lowerBid", { step: BID_STEP })}
            disabled={state.finalBid <= wonAt}
            onClick={() => onBidChange(state.finalBid - BID_STEP)}
            className="btn-ghost disabled:opacity-40"
          >
            −{BID_STEP}
          </button>
          <strong
            aria-live="polite"
            className="font-display text-4xl text-amber-glow tabular-nums sm:text-5xl"
          >
            {state.finalBid}
          </strong>
          <button
            aria-label={t("raiseBid", { step: BID_STEP })}
            onClick={() => onBidChange(state.finalBid + BID_STEP)}
            className="btn-ghost"
          >
            +{BID_STEP}
          </button>
        </div>
      </div>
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
