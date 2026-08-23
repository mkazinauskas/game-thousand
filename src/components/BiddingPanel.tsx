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
  const isYourTurn = state.bidding.turn === humanId;
  const floor =
    state.bidding.currentBid > 0
      ? state.bidding.currentBid + BID_STEP
      : MIN_BID;
  const options = Array.from({ length: 4 }, (_, i) => floor + i * BID_STEP);
  const estimate = estimateHandStrength(state.hands[humanId]);

  return (
    <div className="rounded-xl bg-white/10 backdrop-blur p-4 flex flex-col gap-3 items-center text-center">
      <h2 className="text-lg font-semibold text-white">{t("title")}</h2>
      <p className="text-white/80 text-sm">
        {state.bidding.currentBid > 0
          ? `${t("currentBid")}: ${state.bidding.currentBid} (${
              state.bidding.highBidder !== null
                ? playerName(state.bidding.highBidder)
                : ""
            })`
          : t("noBidYet")}
      </p>
      <p className="text-white/60 text-xs">
        {t("handValue", { value: estimate })}
      </p>
      {isYourTurn ? (
        <div className="flex flex-wrap justify-center gap-2">
          {options.map((amount) => (
            <button
              key={amount}
              onClick={() => onBid(amount)}
              className="rounded-full bg-amber-400 hover:bg-amber-300 text-neutral-900 font-semibold px-4 py-1.5 text-sm shadow"
            >
              {t("bid", { amount })}
            </button>
          ))}
          <button
            onClick={() => onBid("pass")}
            className="rounded-full bg-white/20 hover:bg-white/30 text-white font-semibold px-4 py-1.5 text-sm"
          >
            {t("pass")}
          </button>
        </div>
      ) : (
        <p className="text-white/70 text-sm italic">
          {t("waitingFor", { name: playerName(state.bidding.turn) })}
        </p>
      )}
    </div>
  );
}
