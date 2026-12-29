"use client";

import { useTranslations } from "next-intl";
import { Modal } from "./Modal";

interface RulesModalProps {
  onClose: () => void;
}

export function RulesModal({ onClose }: RulesModalProps) {
  const t = useTranslations("rules");
  const body = t.raw("body") as string[];

  return (
    <Modal title={t("title")} onClose={onClose}>
      <ul className="flex flex-col gap-3 text-sm leading-relaxed text-ivory/85">
        {body.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </Modal>
  );
}
