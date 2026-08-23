"use client";

import { useTranslations } from "next-intl";

interface RulesModalProps {
  onClose: () => void;
}

export function RulesModal({ onClose }: RulesModalProps) {
  const t = useTranslations("rules");
  const tApp = useTranslations("app");
  const body = t.raw("body") as string[];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-neutral-900 text-white rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">{t("title")}</h2>
          <button
            onClick={onClose}
            className="text-white/60 hover:text-white text-sm rounded-full px-2 py-1"
          >
            {tApp("close")} ✕
          </button>
        </div>
        <ul className="flex flex-col gap-3 text-sm text-white/85 leading-relaxed">
          {body.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
