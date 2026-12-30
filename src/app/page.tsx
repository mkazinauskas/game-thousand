import { Shell } from "@/components/Shell";
import { routing } from "@/i18n/routing";

// GitHub Pages can't redirect, so the browser picks the language:
// the one chosen in the game, then the browser's own, then the default
const redirectScript = `
  var locales = ${JSON.stringify(routing.locales)};
  var chosen = (document.cookie.match(/(?:^|; )NEXT_LOCALE=(\\w+)/) || [])[1];
  var wanted = [chosen].concat(navigator.languages.map(function (l) { return l.split("-")[0]; }));
  var locale = wanted.find(function (l) { return locales.includes(l); }) || "${routing.defaultLocale}";
  location.replace(locale + "/");
`;

export default function RootPage() {
  return (
    <Shell locale={routing.defaultLocale}>
      <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
    </Shell>
  );
}
