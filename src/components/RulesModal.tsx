"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

interface RulesModalProps {
  onClose: () => void;
}

export function RulesModal({ onClose }: RulesModalProps) {
  const t = useTranslations("rules");
  const tApp = useTranslations("app");
  const body = t.raw("body") as string[];
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="rules-title"
      className="m-auto max-h-[80vh] w-full max-w-lg rounded-3xl border border-amber-glow/30 bg-night text-ivory shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="rules-title" className="font-display text-2xl font-bold">
            {t("title")}
          </h2>
          <button onClick={onClose} className="btn-ghost">
            {tApp("close")}
          </button>
        </div>
        <ul className="flex flex-col gap-3 text-sm leading-relaxed text-ivory/85">
          {body.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
