import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CardBack } from "@/components/PlayingCard";
import { Shell } from "@/components/Shell";
import { routing, type AppLocale } from "@/i18n/routing";

async function Message({ locale }: { locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: "notFound" });
  return (
    <section lang={locale} className="flex flex-col items-center gap-4">
      <h1 className="font-display text-3xl font-bold text-amber-glow sm:text-4xl">
        {t("title")}
      </h1>
      <p className="max-w-sm text-ivory/80">{t("text")}</p>
      <Link href={`/${locale}`} className="btn-primary">
        {t("back")}
      </Link>
    </section>
  );
}

// GitHub Pages has one 404 page for every address, so it speaks both languages
export default function NotFound() {
  return (
    <Shell locale={routing.defaultLocale}>
      <main className="flex flex-1 flex-col items-center justify-center gap-10 p-6 text-center">
        <div aria-hidden className="flex -space-x-4">
          <div className="-rotate-12"><CardBack /></div>
          <div className="-translate-y-2"><CardBack /></div>
          <div className="rotate-12"><CardBack /></div>
        </div>
        <Message locale="lt" />
        <Message locale="en" />
      </main>
    </Shell>
  );
}
