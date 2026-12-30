import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "export",
  // writes lt/index.html, which GitHub Pages serves at /lt/
  trailingSlash: true,
  // set by the Pages workflow: "/game-thousand", or empty on a custom domain
  basePath: process.env.PAGES_BASE_PATH,
};

export default withNextIntl(nextConfig);
