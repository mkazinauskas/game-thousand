"use client";

import { useLayoutEffect, useState } from "react";
import { useTranslations } from "next-intl";

const SIZES = ["100%", "125%", "150%"];
const LABELS = ["text-xs", "text-base", "text-xl"];
const STORAGE_KEY = "game-thousand:text-size";

// storage throws when the browser blocks site data; the game must still open
function savedSize() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && SIZES.includes(saved) ? saved : SIZES[0];
  } catch {
    return SIZES[0];
  }
}

export function TextSizeSwitcher() {
  const t = useTranslations("textSize");
  const [size, setSize] = useState(savedSize);

  // every size in the game is in rem, so it all grows with the root font
  useLayoutEffect(() => {
    document.documentElement.style.fontSize = size;
  }, [size]);

  function choose(next: string) {
    setSize(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // the size still applies until the page is closed
    }
  }

  return (
    <div
      role="group"
      aria-label={t("title")}
      className="flex rounded-full border border-white/15 bg-white/5 p-1"
    >
      {SIZES.map((option, i) => (
        <button
          key={option}
          aria-pressed={option === size}
          aria-label={option}
          title={`${t("title")}: ${option}`}
          onClick={() => choose(option)}
          className={`h-7 cursor-pointer rounded-full px-2.5 leading-none font-medium transition ${LABELS[i]} ${
            option === size
              ? "bg-amber-glow text-night"
              : "text-ivory/70 hover:text-ivory"
          }`}
        >
          A
        </button>
      ))}
    </div>
  );
}
