// Checks that every figure referenced from content exists, that every image
// not drawn for this app (PNG/JPG) has a credit, and that the in-app
// "Image credits" article lists every credited file.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIG = path.join(root, "src/figures");
const CONTENT = path.join(root, "src/content");
const files = fs.readdirSync(FIG).filter((f) => /\.(svg|png|jpe?g)$/i.test(f));
const credits = JSON.parse(fs.readFileSync(path.join(FIG, "credits.json"), "utf8"));
const creditsPage = fs.readFileSync(path.join(CONTENT, "anatomy/image-credits.md"), "utf8");

let n = 0;
const ok = (msg) => {
  n++;
  console.log("ok  ", msg);
};

for (const f of files.filter((f) => !f.endsWith(".svg"))) {
  assert.ok(credits[f]?.short && credits[f]?.full && credits[f]?.source, `${f} needs a full credits.json entry`);
}
ok("every raster figure has a credit");

for (const f of Object.keys(credits)) {
  assert.ok(files.includes(f), `credits.json lists ${f}, which is not in src/figures/`);
  assert.ok(creditsPage.includes(credits[f].source), `anatomy/image-credits.md must list ${f} (${credits[f].source})`);
}
ok("every credit matches a file and is on the Image credits page");

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const md of walk(CONTENT).filter((f) => f.endsWith(".md"))) {
  for (const m of fs.readFileSync(md, "utf8").matchAll(/!\[[^\]]*\]\(figures\/([^)\s]+)\)/g)) {
    assert.ok(files.includes(m[1]), `${path.relative(root, md)} references missing figure ${m[1]}`);
  }
}
ok("every figure referenced from content exists");

console.log(`\nall ${n} figure checks passed`);
