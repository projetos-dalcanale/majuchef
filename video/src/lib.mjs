// Peças compartilhadas pelas cenas: fontes, ícone, avatares, pratos em SVG chapado e o invólucro <template>.

export const C = {
  bg: "#fdf1f4", surface: "#ffffff", fill: "#f8eaee", fill2: "#efd9df", line: "rgba(120,72,80,.12)",
  text: "#292524", muted: "#6b635e", rose: "#e11d48", roseInk: "#be123c", roseSoft: "#ffe4ea",
  amber: "#d97706", amberSoft: "#fff1d1", amberInk: "#92400e",
  good: "#047857", goodSoft: "#d6f5e8", mid: "#c2410c", midSoft: "#ffedd5",
};
export const SHADOW = "0 2px 4px rgba(80,30,40,.05), 0 30px 60px -28px rgba(80,30,40,.32)";

export const tone = (n) => (n >= 8 ? [C.good, C.goodSoft] : [C.mid, C.midSoft]);
export const nota = (n) => (Number.isInteger(n) ? String(n) : String(n).replace(".", ","));

export const FONTS = `
    @font-face { font-family: "Fraunces"; font-weight: 700; src: url("assets/fonts/fraunces-latin-700-normal.woff2") format("woff2"); }
    @font-face { font-family: "Plus Jakarta Sans"; font-weight: 500; src: url("assets/fonts/plus-jakarta-sans-latin-500-normal.woff2") format("woff2"); }
    @font-face { font-family: "Plus Jakarta Sans"; font-weight: 600; src: url("assets/fonts/plus-jakarta-sans-latin-600-normal.woff2") format("woff2"); }
    @font-face { font-family: "Plus Jakarta Sans"; font-weight: 700; src: url("assets/fonts/plus-jakarta-sans-latin-700-normal.woff2") format("woff2"); }
    @font-face { font-family: "Plus Jakarta Sans"; font-weight: 800; src: url("assets/fonts/plus-jakarta-sans-latin-800-normal.woff2") format("woff2"); }`;

// Composição de cena: estilos, marcação e script dentro de <template>, raiz #root.
export function comp(id, css, body, script) {
  return `<template>
  <style>${FONTS}
    #root { position: absolute; inset: 0; font-family: "Plus Jakarta Sans", sans-serif; color: ${C.text}; }
${css}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
${body}
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
${script}
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
}

// Ícone do app (icon-512.png refeito em SVG). p = prefixo único para o gradiente.
export function icon(p, size, extra = "") {
  return `<svg ${extra} width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="${p}-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f6919f"/><stop offset=".5" stop-color="#e05270"/><stop offset="1" stop-color="#c0123e"/>
      </linearGradient></defs>
      <rect width="512" height="512" rx="114" fill="url(#${p}-g)"/>
      <g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round">
        <path d="M86 136 V205 M104 136 V205 M122 136 V205"/>
        <path d="M86 200 Q86 250 104 258 Q122 250 122 200"/>
      </g>
      <rect x="97" y="250" width="14" height="140" rx="7" fill="#fff"/>
      <circle cx="256" cy="250" r="104" fill="#fff4f6"/>
      <circle cx="256" cy="250" r="84" fill="none" stroke="#ffc9d3" stroke-width="5"/>
      <path d="M256 318 C220 292 207 272 207 252 C207 233 221 222 236 222 C246 222 252 228 256 235 C260 228 266 222 276 222 C291 222 305 233 305 252 C305 272 292 292 256 318 Z" fill="#f59e0b"/>
      <path d="M404 138 C430 158 436 216 414 254 L404 257 Z" fill="#fff"/>
      <rect x="402" y="262" width="14" height="128" rx="7" fill="#fff"/>
    </svg>`;
}

// Avatar sem rosto. who = "naju" | "matheus". Braços com id próprio (p-armL / p-armR) para animar.
export function avatar(p, who, w, extra = "") {
  const naju = who === "naju";
  const head = naju ? "#fb7185" : "#fbbf24";
  const body = naju ? "#e11d48" : "#d97706";
  const arm = naju ? "#be123c" : "#b45309";
  const hair = naju ? "#9f1239" : "#92400e";
  const hairShape = naju
    ? `<circle cx="100" cy="40" r="20" fill="${hair}"/><path d="M58 92 C56 50 80 36 100 36 C120 36 144 50 142 92 C134 70 118 60 100 60 C82 60 66 70 58 92 Z" fill="${hair}"/>
       <path d="M58 88 C54 112 58 128 66 138 L74 112 Z M142 88 C146 112 142 128 134 138 L126 112 Z" fill="${hair}"/>`
    : `<path d="M60 86 C58 54 80 42 100 42 C124 42 142 56 140 86 C132 70 118 64 100 64 C84 64 68 70 60 86 Z" fill="${hair}"/>`;
  return `<svg ${extra} width="${w}" height="${w * 1.2}" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <line id="${p}-armL" x1="62" y1="168" x2="46" y2="230" stroke="${arm}" stroke-width="17" stroke-linecap="round"/>
      <line id="${p}-armR" x1="138" y1="168" x2="154" y2="230" stroke="${arm}" stroke-width="17" stroke-linecap="round"/>
      <path d="M34 240 C34 172 66 140 100 140 C134 140 166 172 166 240 Z" fill="${body}"/>
      <circle cx="100" cy="92" r="44" fill="${head}"/>
      ${hairShape}
    </svg>`;
}

// Pratos chapados, viewBox 100×100.
const PLATE = `<circle cx="50" cy="50" r="47" fill="#fff"/><circle cx="50" cy="50" r="47" fill="none" stroke="#f1d6dc" stroke-width="2"/>`;
export const DISH = {
  risoto: `${PLATE}<circle cx="50" cy="50" r="35" fill="#f9edd2"/>
    <path d="M22 54 C20 34 36 22 52 22 C70 22 80 36 78 52 C76 70 62 80 48 78 C32 76 23 66 22 54 Z" fill="#f2c96b"/>
    <g fill="#fbe3a3"><ellipse cx="38" cy="40" rx="3" ry="1.8"/><ellipse cx="56" cy="34" rx="3" ry="1.8" transform="rotate(30 56 34)"/><ellipse cx="64" cy="58" rx="3" ry="1.8"/><ellipse cx="42" cy="64" rx="3" ry="1.8" transform="rotate(-20 42 64)"/><ellipse cx="50" cy="50" rx="3" ry="1.8"/><ellipse cx="30" cy="54" rx="3" ry="1.8"/><ellipse cx="68" cy="44" rx="3" ry="1.8" transform="rotate(50 68 44)"/></g>
    <g fill="#8a5a33"><path d="M40 46 a7 6 0 0 1 14 0 Z"/><rect x="45" y="45" width="4" height="7" rx="1.5"/><path d="M56 56 a6 5 0 0 1 12 0 Z"/><rect x="60.5" y="55" width="3.5" height="6" rx="1.5"/></g>
    <g fill="#4d9e5a"><path d="M33 44 q4 -6 8 0 q-4 4 -8 0 Z"/><path d="M58 40 q3 -5 7 -1 q-4 4 -7 1 Z"/><path d="M47 66 q3 -5 7 0 q-4 3 -7 0 Z"/></g>`,
  sushi: `<rect x="6" y="20" width="88" height="62" rx="12" fill="#3b2f2c"/><rect x="10" y="24" width="80" height="54" rx="9" fill="#4a3c38"/>
    <g><rect x="16" y="34" width="30" height="16" rx="7" fill="#fffaf2"/><path d="M14 36 C20 26 42 26 48 36 C42 40 20 40 14 36 Z" fill="#fb7a55"/><path d="M22 31 l4 6 M30 30 l4 6 M38 31 l4 6" stroke="#ffc6b3" stroke-width="2" stroke-linecap="round"/></g>
    <g><rect x="16" y="56" width="30" height="16" rx="7" fill="#fffaf2"/><path d="M14 58 C20 48 42 48 48 58 C42 62 20 62 14 58 Z" fill="#fb7a55"/><path d="M22 53 l4 6 M30 52 l4 6 M38 53 l4 6" stroke="#ffc6b3" stroke-width="2" stroke-linecap="round"/></g>
    <g><circle cx="66" cy="40" r="12" fill="#1c2a22"/><circle cx="66" cy="40" r="8.5" fill="#fffaf2"/><circle cx="66" cy="40" r="4" fill="#fb7a55"/></g>
    <g><circle cx="66" cy="64" r="12" fill="#1c2a22"/><circle cx="66" cy="64" r="8.5" fill="#fffaf2"/><circle cx="66" cy="64" r="4" fill="#7cc576"/></g>
    <circle cx="84" cy="52" r="4" fill="#9ccf6e"/>`,
  burguer: `${PLATE}<path d="M22 44 C22 26 36 20 50 20 C64 20 78 26 78 44 Z" fill="#e9a23b"/>
    <g fill="#fff3d0"><ellipse cx="38" cy="30" rx="2.4" ry="1.4"/><ellipse cx="50" cy="26" rx="2.4" ry="1.4"/><ellipse cx="62" cy="31" rx="2.4" ry="1.4"/><ellipse cx="44" cy="36" rx="2.4" ry="1.4"/><ellipse cx="57" cy="37" rx="2.4" ry="1.4"/></g>
    <path d="M18 48 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 v4 h-64 Z" fill="#6cbf4b"/>
    <path d="M20 50 H80 L72 60 L64 52 L56 61 L48 52 L38 60 L30 52 Z" fill="#ffcf3f"/>
    <rect x="20" y="54" width="60" height="11" rx="5.5" fill="#6b3a22"/>
    <path d="M22 68 H78 C78 76 70 80 50 80 C30 80 22 76 22 68 Z" fill="#e39a33"/>`,
  acai: `<ellipse cx="50" cy="56" rx="44" ry="36" fill="#fff"/><ellipse cx="50" cy="44" rx="40" ry="20" fill="#f1d6dc"/>
    <ellipse cx="50" cy="44" rx="36" ry="17" fill="#5b2368"/>
    <path d="M12 46 C14 74 30 88 50 88 C70 88 86 74 88 46 C80 60 66 64 50 64 C34 64 20 60 12 46 Z" fill="#c4b5fd" opacity=".55"/>
    <g fill="#fff2b3" stroke="#e9d27a" stroke-width="1.2"><circle cx="34" cy="40" r="6"/><circle cx="46" cy="36" r="6"/><circle cx="40" cy="48" r="6"/></g>
    <g fill="#c98a3e"><circle cx="58" cy="48" r="2"/><circle cx="63" cy="44" r="2"/><circle cx="60" cy="52" r="2"/><circle cx="67" cy="50" r="2"/><circle cx="55" cy="42" r="2"/></g>
    <path d="M68 34 C64 30 66 26 70 27 C74 26 77 30 73 35 L70 38 Z" fill="#e8424f"/><path d="M68 28 l2 -3 l2 3" stroke="#4d9e5a" stroke-width="2" fill="none"/>`,
  pastel: `${PLATE}<path d="M18 62 C18 36 38 24 56 24 C74 24 86 36 84 52 C82 64 70 68 50 68 C34 68 18 70 18 62 Z" fill="#f2b53a" transform="rotate(-8 50 50)"/>
    <path d="M20 64 C34 70 62 70 82 54" fill="none" stroke="#d98f25" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 6" transform="rotate(-8 50 50)"/>
    <g fill="#f8cf72"><circle cx="44" cy="40" r="2.2"/><circle cx="58" cy="36" r="2"/><circle cx="66" cy="46" r="2.2"/><circle cx="36" cy="52" r="1.8"/></g>
    <path d="M70 72 h16 l-3 10 h-10 Z" fill="#fff" stroke="#f1d6dc" stroke-width="1.5"/><path d="M73 72 v-4 q5 -4 10 0 v4" fill="#e8424f"/>`,
  padoca: `${PLATE}<ellipse cx="38" cy="56" rx="26" ry="15" fill="#e3a04f" transform="rotate(-18 38 56)"/>
    <path d="M24 58 q5 -8 10 -12 M34 62 q5 -8 10 -12 M44 64 q5 -8 9 -11" stroke="#c47a2c" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="36" y="50" width="16" height="6" rx="3" fill="#ffe08a" transform="rotate(-18 44 53)"/>
    <circle cx="68" cy="38" r="17" fill="#fff" stroke="#f1d6dc" stroke-width="2"/><circle cx="68" cy="38" r="12.5" fill="#7a4427"/><path d="M62 36 q6 -4 12 0" stroke="#c08a5c" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M84 36 q8 0 8 6 q0 6 -8 6" fill="none" stroke="#f1d6dc" stroke-width="3"/>`,
};
export function dish(name, size, extra = "") {
  return `<svg ${extra} width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${DISH[name]}</svg>`;
}

export const PIN = (fill, size, extra = "") =>
  `<svg ${extra} width="${size}" height="${size * 1.25}" viewBox="0 0 40 50" xmlns="http://www.w3.org/2000/svg" overflow="visible"><path d="M20 49 C20 49 3 30 3 18 C3 8.6 10.6 1 20 1 C29.4 1 37 8.6 37 18 C37 30 20 49 20 49 Z" fill="${fill}"/><circle cx="20" cy="18" r="7" fill="#fff"/></svg>`;

export const LOCK = (p, size) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <path id="${p}-shackle" d="M30 48 V32 C30 20 39 12 50 12 C61 12 70 20 70 32 V48" fill="none" stroke="${C.amberInk}" stroke-width="10" stroke-linecap="round"/>
      <rect x="18" y="44" width="64" height="48" rx="14" fill="${C.amber}"/>
      <circle cx="50" cy="64" r="7" fill="#fff"/><rect x="47" y="66" width="6" height="13" rx="3" fill="#fff"/>
    </svg>`;
