"use client";

import { useTranslations } from "next-intl";
import { GameState, PlayerId } from "@/lib/game/types";
import { BID_STEP, MIN_BID } from "@/lib/game/rules";
import { estimateHandStrength } from "@/lib/game/ai";

interface BiddingPanelProps {
  state: GameState;
  humanId: PlayerId;
  playerName: (id: PlayerId) => string;
  onBid: (amount: number | "pass") => void;
}

export function BiddingPanel({
  state,
  humanId,
  playerName,
  onBid,
}: BiddingPanelProps) {
  const t = useTranslations("bidding");
  const { currentBid, highBidder, turn } = state.bidding;
  const floor = currentBid > 0 ? currentBid + BID_STEP : MIN_BID;
  const options = Array.from({ length: 4 }, (_, i) => floor + i * BID_STEP);

  return (
    <div className="flex animate-rise flex-col items-center gap-3 text-center">
      <h2 className="text-sm font-medium text-ivory/80">
        {highBidder === null
          ? t("noBidYet")
          : `${t("currentBid")}: ${playerName(highBidder)}`}
      </h2>
      <p
        key={currentBid}
        className="animate-rise font-display text-6xl font-bold text-amber-glow tabular-nums sm:text-7xl"
      >
        {currentBid || "—"}
      </p>
      {turn === humanId ? (
        <>
          <div className="flex flex-wrap justify-center gap-2">
            {options.map((amount) => (
              <button
                key={amount}
                onClick={() => onBid(amount)}
                className="btn-primary"
              >
                {t("bid", { amount })}
              </button>
            ))}
            <button onClick={() => onBid("pass")} className="btn-ghost">
              {t("pass")}
            </button>
          </div>
          <p className="text-xs text-ivory/70">
            {t("handValue", {
              value: estimateHandStrength(state.hands[humanId]),
            })}
          </p>
        </>
      ) : (
        <p aria-live="polite" className="text-sm text-ivory/80">
          {t("waitingFor", { name: playerName(turn) })}
        </p>
      )}
    </div>
  );
}
