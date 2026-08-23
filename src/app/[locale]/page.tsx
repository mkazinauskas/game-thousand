import { setRequestLocale } from "next-intl/server";
import { GameBoardLoader } from "@/components/GameBoardLoader";

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <GameBoardLoader />;
}
