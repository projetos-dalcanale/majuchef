// Gera compositions/t1..t9.html (uma frase por cena) a partir da tabela abaixo.
// Uso: node build-text.mjs
import { writeFileSync } from "node:fs";

const S = [0, 3.6, 7.2, 12, 16.8, 21.6, 26.4, 31.2, 36];
const END = 41;

// *palavra* = palavra-chave em rosa
const frases = [
  { txt: "Onde foi aquele *risoto* mesmo?", tin: 0.25 },
  { txt: "nosso diário de restaurantes", tin: 1.05, sub: true, tout: 2.98 },
  { txt: "Registra ali na *mesa*", tin: 0.3 },
  { txt: "Cada um dá a sua *nota*", tin: 0.3 },
  { txt: "Toda *foto* guardada", tin: 0.3 },
  { txt: "Tudo no *mapa*", tin: 0.3 },
  { txt: "Não sabe onde *comer?*", tin: 0.3 },
  { txt: "E o ano *inteiro* guardado", tin: 0.3 },
  { txt: "o nosso *diário* de restaurantes", tin: 0.35 },
];

const r3 = (x) => Math.round(x * 1000) / 1000;

frases.forEach((f, i) => {
  const n = i + 1;
  const id = `t${n}`;
  const dur = i < 8 ? r3(S[i + 1] + 0.8 - S[i]) : r3(END - S[i]);
  const tout = f.tout ?? (i < 8 ? r3(S[i + 1] - S[i] - 0.32) : null);
  const words = f.txt.split(" ").map((w) => {
    const key = w.startsWith("*");
    const clean = w.replace(/\*/g, "");
    return `<span class="${id}-w${key ? " " + id + "-key" : ""}">${clean}</span>`;
  });
  // flutuação: período de 2,4 s (um compasso), repeat finito até o fim do espaço
  const floatReps = Math.max(1, Math.floor((dur - f.tin) / 1.2) - 1);
  const box = f.sub
    ? `top: 368px; height: 70px; font-family: "Plus Jakarta Sans", sans-serif; font-weight: 600; font-size: 40px; color: #6b635e; letter-spacing: -0.01em;`
    : `top: 230px; height: 190px; font-family: "Fraunces", serif; font-weight: 700; font-size: 70px; line-height: 1.08; color: #292524; letter-spacing: -0.02em;`;

  const html = `<template>
  <style>
    @font-face { font-family: "Fraunces"; font-weight: 700; src: url("assets/fonts/fraunces-latin-700-normal.woff2") format("woff2"); }
    @font-face { font-family: "Plus Jakarta Sans"; font-weight: 600; src: url("assets/fonts/plus-jakarta-sans-latin-600-normal.woff2") format("woff2"); }
    #root { position: absolute; inset: 0; pointer-events: none; }
    #${id}-box { position: absolute; left: 70px; width: 940px; ${box} display: flex; align-items: center; justify-content: center; text-align: center; }
    #${id}-line { display: block; width: 100%; will-change: transform; }
    .${id}-w { display: inline-block; margin: 0 0.02em; opacity: 0; will-change: transform, filter, opacity; }
    .${id}-key { color: #e11d48; }
  </style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
    <div id="${id}-box" data-layout-allow-safe-zone>
      <div id="${id}-line">${words.join(" ")}</div>
    </div>
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
      const W = "#${id}-box .${id}-w";
      tl.fromTo(W, { y: 34, opacity: 0, filter: "blur(9px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.065 }, ${f.tin});
      tl.fromTo("#${id}-line", { y: -3 }, { y: 3, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: ${floatReps} }, ${r3(f.tin + 0.4)});
${tout !== null ? `      tl.fromTo(W, { y: 0, opacity: 1, filter: "blur(0px)" },
        { y: -24, opacity: 0, filter: "blur(7px)", duration: 0.42, ease: "power3.in", stagger: 0.045, immediateRender: false }, ${tout});
` : ""}      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
  writeFileSync(new URL(`./compositions/${id}.html`, import.meta.url), html);
  console.log(id, "dur", dur, "out", tout);
});
