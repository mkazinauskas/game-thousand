"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex rounded-full bg-white/10 p-0.5 text-xs sm:text-sm">
      {routing.locales.map((loc) => (
        <button
          key={loc}
          onClick={() => router.replace(pathname, { locale: loc })}
          className={`px-2.5 py-1 rounded-full font-medium uppercase transition-colors ${
            loc === locale
              ? "bg-amber-400 text-neutral-900"
              : "text-white/70 hover:text-white"
          }`}
        >
          {loc}
        </button>
      ))}
    </div>
  );
}
