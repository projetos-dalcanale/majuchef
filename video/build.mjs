// Monta compositions/ a partir de src/ (cenas) e build-text.mjs (frases). Uso: node build.mjs
import { writeFileSync, existsSync } from "node:fs";
import { comp } from "./src/lib.mjs";

await import("./build-text.mjs");
for (let n = 1; n <= 9; n++) {
  const id = `s${n}`;
  const src = new URL(`./src/${id}.mjs`, import.meta.url);
  const html = existsSync(src)
    ? (await import(src.href)).default
    : comp(id, "", "    <!-- cena ainda não feita -->", "");
  writeFileSync(new URL(`./compositions/${id}.html`, import.meta.url), html);
  console.log(id, existsSync(src) ? "ok" : "vazia");
}
