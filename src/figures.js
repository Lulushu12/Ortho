// Figures live in src/figures/ and are referenced from Markdown by a path
// relative to src/, e.g. ![Alt text](figures/garden-classification.svg).
// Importing them through Vite gives each a hashed URL under assets/, so the
// service worker precaches them for offline use and the Android build (base
// "./") resolves them too. Unknown paths pass through unchanged.
//
// Images not drawn for this app (PNG/JPG, e.g. Gray's plates) need an entry
// in figures/credits.json; `npm test` fails without one.
import CREDITS from "./figures/credits.json";

const FIGURES = import.meta.glob("./figures/*.{svg,png,jpg}", { query: "?url", import: "default", eager: true });

export function figureInfo(src) {
  const name = src.replace(/^\.?\//, "").replace(/^figures\//, "");
  const url = FIGURES["./figures/" + name];
  if (!url) return { url: src, credit: null, raster: /\.(png|jpe?g)$/i.test(src) };
  return { url, credit: CREDITS[name]?.short || null, raster: !name.endsWith(".svg") };
}
