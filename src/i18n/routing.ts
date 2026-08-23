import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "lt"],
  defaultLocale: "lt",
});

export type AppLocale = (typeof routing.locales)[number];
