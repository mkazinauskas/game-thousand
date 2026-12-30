"use client";

import { ReactNode, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ title, onClose, children }: ModalProps) {
  const t = useTranslations("app");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="modal-title"
      className="m-auto max-h-[80vh] w-full max-w-lg rounded-3xl border border-amber-glow/30 bg-night text-ivory shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h2 id="modal-title" className="font-display text-2xl font-bold">
            {title}
          </h2>
          <button onClick={onClose} className="btn-ghost">
            {t("close")}
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
