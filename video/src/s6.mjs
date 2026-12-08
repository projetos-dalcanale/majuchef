// Cena 6 (21,6–26,4 s): "Tudo no mapa". Mapa desenhado, pinos rosa (visitados) e âmbar (quero visitar), "1,2 km daqui".
import { C, SHADOW, comp, PIN } from "./lib.mjs";

// coordenadas no mapa (940×700)
const pins = [
  [210, 250, C.rose], [430, 170, C.rose], [640, 290, C.rose], [330, 420, C.rose], [770, 160, C.rose],
  [560, 470, C.amber], [140, 470, C.amber], [820, 400, C.amber],
];
const ME = [300, 300];
const ALVO = pins[5];

const ruas = [
  "M-20 120 C200 140 420 90 960 150", "M-20 340 C240 330 560 380 960 320", "M120 -20 C140 200 110 420 160 560",
  "M480 -20 C470 180 520 380 500 560", "M760 -20 C800 160 740 360 820 560", "M-20 520 C300 500 640 540 960 500",
];
const ruelas = [
  "M-20 230 C300 250 600 210 960 240", "M300 -20 C320 200 280 400 330 560", "M620 -20 C640 200 600 400 650 560", "M-20 440 C300 430 640 460 960 420",
];

const css = `
    #s6-map { position: absolute; left: 70px; top: 462px; width: 940px; height: 700px; }
    #s6-mf { will-change: transform; position: absolute; inset: 0; border-radius: 54px; overflow: hidden; box-shadow: ${SHADOW}; border: 8px solid #fff; background: #fbf4ec; }
    #s6-cam { position: absolute; left: -8px; top: -8px; width: 940px; height: 700px; }
    .s6-r { stroke-dasharray: 1400 1400; }
    .s6-pin { position: absolute; width: 64px; height: 80px; }
    .s6-pin svg { filter: drop-shadow(0 8px 8px rgba(80,30,40,.28)); }
    #s6-me { position: absolute; left: ${ME[0] - 22}px; top: ${ME[1] - 22}px; width: 44px; height: 44px; }
    #s6-me b { position: absolute; inset: 0; border-radius: 50%; background: ${C.text}; border: 7px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,.25); }
    #s6-ring { position: absolute; left: -38px; top: -38px; width: 120px; height: 120px; border-radius: 50%; background: rgba(225,29,72,.22); }
    #s6-leg { position: absolute; left: 30px; top: 26px; display: flex; gap: 12px; }
    .s6-chip { height: 52px; padding: 0 20px; border-radius: 999px; background: rgba(255,255,255,.94); box-shadow: 0 6px 16px -8px rgba(80,30,40,.3);
      display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 24px; }
    .s6-chip i { width: 16px; height: 16px; border-radius: 50%; display: block; }
    #s6-card { position: absolute; left: 140px; top: 1186px; width: 800px; height: 120px; }
    #s6-cf { position: absolute; inset: 0; border-radius: 38px; background: ${C.surface}; box-shadow: ${SHADOW}; border: 1px solid ${C.line};
      display: flex; align-items: center; gap: 22px; padding: 0 30px; }
    #s6-cpin { width: 52px; height: 65px; flex: none; }
    #s6-ct { flex: 1; }
    #s6-cn { font-family: "Fraunces", serif; font-weight: 700; font-size: 40px; line-height: 1.1; }
    #s6-cs { font-size: 28px; font-weight: 700; color: ${C.amberInk}; margin-top: 2px; }
    #s6-km { flex: none; height: 64px; padding: 0 22px; border-radius: 22px; background: ${C.roseSoft}; color: ${C.roseInk}; display: flex; align-items: center;
      font-weight: 800; font-size: 30px; }`;

const body = `
    <div id="s6-map"><div id="s6-mf"><div id="s6-cam">
      <svg width="940" height="700" viewBox="0 0 940 700">
        <path d="M-20 590 C200 560 420 600 620 570 C760 550 880 575 960 560 V720 H-20 Z" fill="#f6e3b4"/>
        <path id="s6-sea" d="M-20 625 C200 600 420 640 620 610 C760 592 880 615 960 600 V720 H-20 Z" fill="#bfe3f0"/>
        <path d="M60 640 q20 -8 40 0 M300 652 q20 -8 40 0 M560 636 q20 -8 40 0 M800 628 q20 -8 40 0" stroke="#e3f4fa" stroke-width="5" fill="none" stroke-linecap="round"/>
        <ellipse cx="610" cy="200" rx="80" ry="54" fill="#cdebc6"/><ellipse cx="200" cy="380" rx="62" ry="44" fill="#cdebc6"/><ellipse cx="850" cy="260" rx="50" ry="70" fill="#cdebc6"/>
        <g fill="none" stroke="#f1e4d6" stroke-width="10" stroke-linecap="round">${ruelas.map((d) => `<path class="s6-r" d="${d}"/>`).join("")}</g>
        <g fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round">${ruas.map((d) => `<path class="s6-r" d="${d}"/>`).join("")}</g>
        <path id="s6-route" d="M${ME[0]} ${ME[1]} C${ME[0] + 60} ${ME[1] + 120} ${ALVO[0] - 140} ${ALVO[1] - 40} ${ALVO[0]} ${ALVO[1] - 34}" fill="none" stroke="${C.rose}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 16"/>
      </svg>
      <div id="s6-me"><i id="s6-ring"></i><b></b></div>
      ${pins.map(([x, y, c], i) => `<div id="s6-p${i}" class="s6-pin" style="left:${x - 32}px;top:${y - 80}px">${PIN(c, 64)}</div>`).join("\n      ")}
    </div>
    <div id="s6-leg"><div class="s6-chip"><i style="background:${C.rose}"></i>Visitados</div><div class="s6-chip"><i style="background:${C.amber}"></i>Quero visitar</div></div>
    </div></div>
    <div id="s6-card" data-layout-allow-safe-zone><div id="s6-cf">
      ${PIN(C.amber, 52, 'id="s6-cpin"')}
      <div id="s6-ct"><div id="s6-cn">Açaí da Orla</div><div id="s6-cs">Quero visitar</div></div>
      <div id="s6-km">1,2 km daqui</div>
    </div></div>`;

let pinJs = "";
pins.forEach((_, i) => {
  pinJs += `      tl.fromTo("#s6-p${i}", { y: -90, scale: 0, rotation: -24, opacity: 0 }, { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: "back.out(1.9)", transformOrigin: "50% 100%" }, ${(1.0 + i * 0.1).toFixed(2)});\n`;
});

const script = `
      // mapa entra, a câmera aproxima devagar e as ruas se desenham
      tl.fromTo("#s6-map", { y: 220, opacity: 0, rotation: -3 }, { y: 0, opacity: 1, rotation: 0, duration: 1.0, ease: "expo.out" }, 0.0);
      tl.fromTo("#s6-cam", { scale: 1.14 }, { scale: 1, duration: 4.4, ease: "power2.out" }, 0.0);
      tl.fromTo(".s6-r", { strokeDashoffset: 1400 }, { strokeDashoffset: 0, duration: 1.2, ease: "expo.out", stagger: 0.06 }, 0.2);
      tl.fromTo("#s6-leg", { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: "expo.out" }, 0.6);
      tl.fromTo("#s6-me", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 0.8);
      tl.fromTo("#s6-ring", { scale: 0.3, opacity: 0.9 }, { scale: 1.3, opacity: 0, duration: 1.2, ease: "expo.out", repeat: 2 }, 1.0);
${pinJs}      // rota até o desejo mais perto e o card com a distância
      tl.fromTo("#s6-route", { strokeDashoffset: 300 }, { strokeDashoffset: 0, duration: 0.9, ease: "expo.out" }, 2.1);
      tl.fromTo("#s6-route", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power1.out" }, 2.1);
      tl.to("#s6-p5", { keyframes: { scale: [1, 1.3, 1] }, duration: 0.5, ease: "sine.inOut" }, 2.6);
      tl.fromTo("#s6-card", { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, ease: "expo.out" }, 2.45);
      tl.fromTo("#s6-cpin", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 2.6);
      tl.fromTo("#s6-km", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 2.8);
      tl.fromTo("#s6-mf", { y: -4 }, { y: 4, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 2 }, 1.0);
      // saída
      tl.fromTo("#s6-map", { y: 0, opacity: 1 }, { y: -220, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.5);
      tl.fromTo("#s6-card", { y: 0, opacity: 1 }, { y: -160, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.58);`;

export default comp("s6", css, body, script);
