"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex rounded-full border border-white/15 bg-white/5 p-1 text-sm">
      {routing.locales.map((loc) => (
        <button
          key={loc}
          aria-pressed={loc === locale}
          onClick={() => router.replace(pathname, { locale: loc })}
          className={`cursor-pointer rounded-full px-2.5 py-1 font-medium uppercase transition ${
            loc === locale
              ? "bg-amber-glow text-night"
              : "text-ivory/70 hover:text-ivory"
          }`}
        >
          {loc}
        </button>
      ))}
    </div>
  );
}
