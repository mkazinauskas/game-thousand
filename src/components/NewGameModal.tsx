"use client";

import { useTranslations } from "next-intl";
import { BOT_LEVELS, BotLevel } from "@/lib/game/types";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Modal } from "./Modal";

interface NewGameModalProps {
  current: BotLevel;
  onChoose: (level: BotLevel) => void;
  onClose: () => void;
}

export function NewGameModal({ current, onChoose, onClose }: NewGameModalProps) {
  const t = useTranslations("botLevel");

  return (
    <Modal title={t("title")} onClose={onClose}>
      <div className="flex flex-col gap-3">
        {/* the picker covers the switch in the page header */}
        <div className="self-start">
          <LanguageSwitcher />
        </div>
        {BOT_LEVELS.map((level, i) => (
          <button
            key={level}
            onClick={() => onChoose(level)}
            aria-current={level === current}
            className="panel flex cursor-pointer items-center justify-between gap-4 p-4 text-left transition hover:border-amber-glow/70 hover:bg-amber-glow/10 aria-[current=true]:border-amber-glow/70"
          >
            <span>
              <strong className="block font-display text-lg">
                {t(`${level}.name`)}
              </strong>
              <span className="text-sm text-ivory/75">
                {t(`${level}.hint`)}
              </span>
            </span>
            <span aria-hidden className="shrink-0 text-xl text-amber-glow">
              {"♠".repeat(i + 1)}
              <span className="opacity-25">
                {"♠".repeat(BOT_LEVELS.length - i - 1)}
              </span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
