import { useTranslations } from "next-intl";
import { CardBack } from "@/components/PlayingCard";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <div aria-hidden className="flex -space-x-4">
        <div className="-rotate-12"><CardBack /></div>
        <div className="-translate-y-2"><CardBack /></div>
        <div className="rotate-12"><CardBack /></div>
      </div>
      <h1 className="font-display text-3xl font-bold text-amber-glow sm:text-4xl">
        {t("title")}
      </h1>
      <p className="max-w-sm text-ivory/80">{t("text")}</p>
      <Link href="/" className="btn-primary">
        {t("back")}
      </Link>
    </main>
  );
}
