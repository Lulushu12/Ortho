// Diagrams live in src/figures/ and are referenced from Markdown by a path
// relative to src/, e.g. ![Alt text](figures/garden-classification.svg).
// Importing them through Vite gives each a hashed URL under assets/, so the
// service worker precaches them for offline use and the Android build (base
// "./") resolves them too. Unknown paths pass through unchanged.
const FIGURES = import.meta.glob("./figures/*.svg", { query: "?url", import: "default", eager: true });

export function figureUrl(src) {
  return FIGURES["./" + src.replace(/^\.?\//, "")] || src;
}
