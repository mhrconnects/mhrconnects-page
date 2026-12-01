import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fonts are bundled in public/fonts (Anton + Montserrat, SIL Open Font License)
// so renders don't depend on reaching Google Fonts.
export const headlineFont = "Anton";
export const bodyFont = "Montserrat";

loadFont({ family: headlineFont, url: staticFile("fonts/Anton-Regular.woff2"), weight: "400" });
loadFont({ family: bodyFont, url: staticFile("fonts/Montserrat-Variable.woff2"), weight: "100 900" });

// Caption highlight per speaker: guest gold, host (MHRCONNECTS) blue.
export const COLORS = {
  guest: "#FFC93C",
  host: "#4FD1FF",
} as const;
