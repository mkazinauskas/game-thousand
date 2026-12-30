import { Alegreya_Sans, Lora } from "next/font/google";
import type { AppLocale } from "@/i18n/routing";

const alegreyaSans = Alegreya_Sans({
  variable: "--font-alegreya-sans",
  weight: ["400", "500", "700"],
  subsets: ["latin", "latin-ext"],
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin", "latin-ext"],
});

export function Shell({
  locale,
  children,
}: {
  locale: AppLocale;
  children?: React.ReactNode;
}) {
  return (
    <html
      lang={locale}
      className={`${alegreyaSans.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div aria-hidden className="sash" />
        {children}
      </body>
    </html>
  );
}
