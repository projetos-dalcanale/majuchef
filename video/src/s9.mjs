// Cena 9 (36–41 s): a câmera sai do celular, o celular vira a capa (ícone grande), "MajuChef" e "Matheus & Naju ♥".
import { C, comp } from "./lib.mjs";

// celular (coordenadas da tela 1080×1920) e o ícone final
const PH = { x: 340, y: 505, w: 400, h: 830, rx: 66 };
const IC = { x: 350, y: 560, w: 380, h: 380, rx: 86 };
const SC = { x: 354, y: 519, w: 372, h: 802, rx: 52 };
const k = IC.w / 512;

const letters = "MajuChef".split("").map((l) => `<span class="s9-l">${l}</span>`).join("");

// corações subindo em volta do logo (determinístico)
const hearts = [[250, 860, 44, C.rose], [830, 800, 36, C.amber], [180, 640, 30, "#fb7185"], [900, 620, 40, C.rose], [160, 1000, 28, C.amber], [930, 990, 32, "#fb7185"]];
const H = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><path d="M50 88 C20 66 6 50 6 32 C6 18 17 8 30 8 C39 8 46 13 50 20 C54 13 61 8 70 8 C83 8 94 18 94 32 C94 50 80 66 50 88 Z" fill="${c}"/></svg>`;

const css = `
    #s9-cam { position: absolute; inset: 0; }
    #s9-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #s9-shadow { position: absolute; left: 380px; top: 900px; width: 320px; height: 60px; border-radius: 50%; background: rgba(190,18,60,.28); filter: blur(22px); opacity: 0; }
    #s9-name { position: absolute; left: 0; right: 0; top: 990px; text-align: center; font-family: "Fraunces", serif; font-weight: 700; font-size: 120px;
      letter-spacing: -0.02em; color: ${C.roseInk}; line-height: 1.1; }
    .s9-l { display: inline-block; opacity: 0; }
    #s9-by { position: absolute; left: 0; right: 0; top: 1160px; display: flex; justify-content: center; align-items: center; gap: 14px;
      font-weight: 700; font-size: 46px; color: ${C.text}; }
    .s9-bw { display: inline-block; opacity: 0; }
    #s9-heart { display: inline-block; width: 52px; height: 52px; opacity: 0; }
    .s9-h { position: absolute; opacity: 0; }`;

const body = `
    <div id="s9-cam">
      <div id="s9-shadow"></div>
      <svg id="s9-svg" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="s9-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f6919f"/><stop offset=".5" stop-color="#e05270"/><stop offset="1" stop-color="#c0123e"/>
        </linearGradient></defs>
        <rect id="s9-bez" x="${PH.x}" y="${PH.y}" width="${PH.w}" height="${PH.h}" rx="${PH.rx}" fill="#2b2523"/>
        <rect id="s9-ico" x="${PH.x}" y="${PH.y}" width="${PH.w}" height="${PH.h}" rx="${PH.rx}" fill="url(#s9-g)" opacity="0"/>
        <rect id="s9-scr" x="${SC.x}" y="${SC.y}" width="${SC.w}" height="${SC.h}" rx="${SC.rx}" fill="${C.bg}"/>
        <g id="s9-ui">
          <rect x="374" y="580" width="150" height="22" rx="8" fill="${C.roseInk}" opacity=".85"/>
          <rect x="374" y="620" width="210" height="34" rx="10" fill="${C.text}"/>
          ${[0, 1, 2, 3, 4].map((i) => `<rect x="370" y="${690 + i * 100}" width="340" height="86" rx="22" fill="#fff"/><rect x="382" y="${703 + i * 100}" width="60" height="60" rx="18" fill="${i % 2 ? C.amberSoft : C.roseSoft}"/><rect x="456" y="${715 + i * 100}" width="150" height="16" rx="8" fill="${C.text}" opacity=".8"/><rect x="456" y="${741 + i * 100}" width="110" height="12" rx="6" fill="${C.muted}" opacity=".5"/><rect x="650" y="${709 + i * 100}" width="48" height="48" rx="16" fill="${C.goodSoft}"/>`).join("")}
        </g>
        <g transform="translate(${IC.x} ${IC.y}) scale(${k.toFixed(4)})">
          <g id="s9-fork" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round">
            <path d="M86 136 V205 M104 136 V205 M122 136 V205"/><path d="M86 200 Q86 250 104 258 Q122 250 122 200"/>
            <rect x="97" y="250" width="14" height="140" rx="7" fill="#fff" stroke="none"/>
          </g>
          <g id="s9-plate"><circle cx="256" cy="250" r="104" fill="#fff4f6"/><circle cx="256" cy="250" r="84" fill="none" stroke="#ffc9d3" stroke-width="5"/></g>
          <path id="s9-hrt" d="M256 318 C220 292 207 272 207 252 C207 233 221 222 236 222 C246 222 252 228 256 235 C260 228 266 222 276 222 C291 222 305 233 305 252 C305 272 292 292 256 318 Z" fill="#f59e0b"/>
          <g id="s9-knife"><path d="M404 138 C430 158 436 216 414 254 L404 257 Z" fill="#fff"/><rect x="402" y="262" width="14" height="128" rx="7" fill="#fff"/></g>
        </g>
        <clipPath id="s9-clip"><rect x="${IC.x}" y="${IC.y}" width="${IC.w}" height="${IC.h}" rx="${IC.rx}"/></clipPath>
        <g clip-path="url(#s9-clip)"><g transform="rotate(20 ${IC.x + IC.w / 2} ${IC.y + IC.h / 2})">
          <rect id="s9-shine" x="${IC.x - 160}" y="${IC.y - 80}" width="70" height="${IC.h + 160}" fill="#fff" opacity="0"/>
        </g></g>
      </svg>
    </div>
    ${hearts.map(([x, y, s, c], i) => `<div id="s9-h${i}" class="s9-h" style="left:${x - s / 2}px;top:${y - s / 2}px">${H(s, c)}</div>`).join("\n    ")}
    <div id="s9-name">${letters}</div>
    <div id="s9-by"><span class="s9-bw">Matheus</span><span class="s9-bw">&amp;</span><span class="s9-bw">Naju</span><span id="s9-heart">${H(52, C.rose)}</span></div>`;

let heartJs = "";
hearts.forEach((_, i) => {
  const t = (2.7 + i * 0.22).toFixed(2);
  heartJs += `      tl.fromTo("#s9-h${i}", { y: 40, scale: 0, rotation: -24, opacity: 0 }, { y: 0, scale: 1, rotation: 0, opacity: 0.9, duration: 0.6, ease: "back.out(1.9)" }, ${t});\n`;
  heartJs += `      tl.fromTo("#s9-h${i}", { x: 0 }, { x: ${i % 2 ? 8 : -8}, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: 2 }, ${(+t + 0.2).toFixed(2)});\n`;
});

const script = `
      gsap.set("#s9-cam", { transformOrigin: "540px 920px" });
      gsap.set("#s9-fork", { svgOrigin: "104 260", smoothOrigin: false });
      gsap.set("#s9-knife", { svgOrigin: "409 260", smoothOrigin: false });
      gsap.set("#s9-plate", { svgOrigin: "256 250", smoothOrigin: false });
      gsap.set("#s9-hrt", { svgOrigin: "256 270", smoothOrigin: false });
      // a câmera sai de dentro da tela
      tl.fromTo("#s9-cam", { scale: 3.3, y: 40 }, { scale: 1, y: 0, duration: 1.0, ease: "expo.out" }, 0.0);
      // o celular vira o ícone
      tl.fromTo("#s9-ui", { opacity: 1 }, { opacity: 0, duration: 0.3, ease: "power2.in" }, 0.9);
      tl.fromTo("#s9-scr", { attr: { x: ${SC.x}, y: ${SC.y}, width: ${SC.w}, height: ${SC.h}, rx: ${SC.rx} } },
        { attr: { x: ${IC.x + 40}, y: ${IC.y + 40}, width: ${IC.w - 80}, height: ${IC.h - 80}, rx: 70 }, duration: 0.8, ease: "expo.inOut" }, 1.0);
      tl.fromTo("#s9-scr", { opacity: 1 }, { opacity: 0, duration: 0.35, ease: "power2.in" }, 1.2);
      tl.fromTo(["#s9-bez", "#s9-ico"], { attr: { x: ${PH.x}, y: ${PH.y}, width: ${PH.w}, height: ${PH.h}, rx: ${PH.rx} } },
        { attr: { x: ${IC.x}, y: ${IC.y}, width: ${IC.w}, height: ${IC.h}, rx: ${IC.rx} }, duration: 0.8, ease: "expo.inOut" }, 1.0);
      tl.fromTo("#s9-bez", { opacity: 1 }, { opacity: 0, duration: 0.3, ease: "power2.inOut" }, 1.6);
      tl.fromTo("#s9-ico", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.inOut" }, 1.15);
      tl.fromTo("#s9-shadow", { opacity: 0, scaleX: 0.6 }, { opacity: 1, scaleX: 1, duration: 0.8, ease: "expo.out" }, 1.5);
      // detalhes do ícone entram com passada do ponto
      tl.fromTo("#s9-plate", { scale: 0 }, { scale: 1, duration: 0.6, ease: "back.out(1.9)" }, 1.6);
      tl.fromTo("#s9-fork", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 1.7);
      tl.fromTo("#s9-knife", { scale: 0, rotation: 24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 1.78);
      tl.fromTo("#s9-hrt", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 1.88);
      tl.fromTo("#s9-shine", { x: 0 }, { x: 640, duration: 0.8, ease: "power2.inOut" }, 2.5);
      tl.to("#s9-shine", { keyframes: { opacity: [0, 0.45, 0.45, 0] }, duration: 0.8, ease: "none" }, 2.5);
      // nome letra a letra e assinatura
      tl.fromTo(".s9-l", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.035 }, 1.95);
      tl.fromTo(".s9-bw", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.065 }, 2.45);
      tl.fromTo("#s9-heart", { scale: 0, rotation: -24, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: "back.out(1.9)" }, 2.72);
      // coração pulsa (o do ícone e o da assinatura)
      tl.to("#s9-hrt", { keyframes: { scale: [1, 1.14, 1, 1.08, 1] }, duration: 0.8, ease: "sine.inOut", repeat: 1 }, 3.0);
      tl.to("#s9-heart", { keyframes: { scale: [1, 1.22, 1, 1.12, 1] }, duration: 0.8, ease: "sine.inOut", repeat: 1 }, 3.4);
${heartJs}      // flutuação final
      tl.fromTo("#s9-svg", { y: 0 }, { y: -8, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, 2.4);`;

export default comp("s9", css, body, script);
