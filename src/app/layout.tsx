import type { Metadata, Viewport } from "next";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import "./globals.css";

export const viewport: Viewport = { themeColor: "#0b1220" };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({
    locale: routing.defaultLocale,
    namespace: "app",
  });
  return {
    // set by the Pages workflow
    metadataBase: new URL(process.env.PAGES_ORIGIN ?? "http://localhost:3000"),
    title: t("pageTitle"),
    description: t("subtitle"),
  };
}

// each page brings its own <html>, because its language differs
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
