// Cena 7 (26,4–31,2 s): "Não sabe onde comer?" A roleta gira e para em "Padoca da Vila". Confete e "Sorteado!".
import { writeFileSync } from "node:fs";
import { C, SHADOW, comp } from "./lib.mjs";

const NOMES = ["Padoca da Vila", "Sushi Hanami", "Açaí da Orla", "Burguer do Porto", "Pastelaria Gonzaga", "Nonna Rosa"];
const CORES = ["#e11d48", "#d97706", "#be123c", "#ea580c", "#9f1239", "#b45309"]; // as mesmas da roleta do app
const R = 310;
const P = (a) => [(R * Math.sin((a * Math.PI) / 180)).toFixed(1), (-R * Math.cos((a * Math.PI) / 180)).toFixed(1)];
const slices = NOMES.map((n, i) => {
  const [x0, y0] = P(i * 60), [x1, y1] = P(i * 60 + 60);
  const a = i * 60 + 30;
  return `<path d="M0 0 L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z" fill="${CORES[i]}"/>
        <text transform="rotate(${a - 90})" x="104" y="8" text-anchor="start" font-family="Plus Jakarta Sans" font-weight="700" font-size="22" fill="#fff">${n}</text>`;
}).join("\n        ");
const [wx0, wy0] = P(0), [wx1, wy1] = P(60);

// giro: arranca (power2.in) e freia longo (power3.out) com velocidade contínua na emenda; para em 698° (Padoca no topo)
const T0 = 0.95, D1 = 0.5, D2 = 2.0, A1 = 190, A2 = 508;
const ang = (t) => {
  if (t <= T0) return 0;
  if (t <= T0 + D1) { const x = (t - T0) / D1; return A1 * x * x; }
  const x = Math.min(1, (t - T0 - D1) / D2); return A1 + A2 * (1 - Math.pow(1 - x, 3));
};
// tique do ponteiro sempre que uma divisa de fatia passa pelo topo (também vai para a música)
const ticks = [];
for (let t = T0, prev = 0; t <= T0 + D1 + D2 + 0.01; t += 1 / 600) {
  const a = ang(t);
  if (Math.floor(a / 60) > Math.floor(prev / 60)) ticks.push(+t.toFixed(3));
  prev = a;
}
writeFileSync(new URL("../roleta-ticks.json", import.meta.url), JSON.stringify({ sceneStart: 26.4, ticks }));
let tickJs = "";
ticks.forEach((t, i) => {
  const gap = (ticks[i + 1] ?? t + 0.4) - t;
  const d = Math.min(0.2, gap * 0.9);
  if (d >= 0.09) tickJs += `      tl.to("#s7-ptr", { keyframes: { rotation: [0, -16, 0] }, duration: ${d.toFixed(3)}, ease: "sine.out" }, ${t});\n`;
});

// confete determinístico
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const CONF = [C.rose, C.amber, C.good, "#fb7185", "#fbbf24", "#f9a8d4"];
let confHtml = "", confJs = "";
for (let i = 0; i < 30; i++) {
  const ang2 = (i / 30) * 2 * Math.PI + rnd() * 0.3;
  const dist = 330 + rnd() * 130;
  const dx = Math.cos(ang2) * dist, dy = Math.sin(ang2) * dist * (Math.sin(ang2) < 0 ? 0.75 : 1);
  const w = 12 + rnd() * 8, h = 18 + rnd() * 10;
  confHtml += `<i id="s7-k${i}" class="s7-k"><b id="s7-kb${i}" style="width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;background:${CONF[i % CONF.length]}"></b></i>`;
  const t = (3.5 + (i % 6) * 0.018).toFixed(3);
  confJs += `      tl.fromTo("#s7-k${i}", { x: 0, y: 0, opacity: 0 }, { x: ${dx.toFixed(0)}, y: ${dy.toFixed(0)}, opacity: 1, duration: 0.9, ease: "expo.out" }, ${t});\n`;
  confJs += `      tl.fromTo("#s7-kb${i}", { y: 0, rotation: 0 }, { y: ${(260 + rnd() * 200).toFixed(0)}, rotation: ${((rnd() - 0.5) * 900).toFixed(0)}, duration: 1.3, ease: "power2.in" }, ${(+t + 0.25).toFixed(3)});\n`;
}

const css = `
    #s7-wheel { position: absolute; left: 220px; top: 470px; width: 640px; height: 640px; }
    #s7-float { will-change: transform; position: absolute; inset: 0; }
    #s7-bump { position: absolute; inset: 0; border-radius: 50%; background: ${C.surface}; padding: 10px;
      box-shadow: 0 0 0 7px ${C.rose}, 0 50px 80px -36px rgba(80,30,40,.5); }
    #s7-spin { width: 620px; height: 620px; border-radius: 50%; overflow: hidden; }
    #s7-win { opacity: 0; }
    #s7-hub { position: absolute; left: 235px; top: 235px; width: 170px; height: 170px; border-radius: 50%; background: ${C.surface};
      box-shadow: 0 8px 26px rgba(0,0,0,.28), 0 0 0 9px ${C.roseSoft}; display: grid; place-items: center;
      font-weight: 800; font-size: 31px; color: ${C.roseInk}; letter-spacing: .02em; }
    #s7-ptrw { position: absolute; left: 508px; top: 438px; width: 64px; height: 72px; }
    #s7-ptr { width: 64px; height: 72px; filter: drop-shadow(0 4px 4px rgba(0,0,0,.35)); }
    #s7-conf { position: absolute; left: 540px; top: 790px; width: 0; height: 0; }
    .s7-k { position: absolute; left: 0; top: 0; display: block; opacity: 0; }
    .s7-k b { display: block; border-radius: 3px; margin: -12px 0 0 -8px; }
    #s7-res { position: absolute; left: 150px; top: 1136px; width: 780px; height: 168px; }
    #s7-resf { position: absolute; inset: 0; border-radius: 44px; background: ${C.surface}; box-shadow: ${SHADOW}; border: 1px solid ${C.line}; }
    #s7-pill { position: absolute; left: 0; right: 0; top: 18px; display: flex; justify-content: center; }
    #s7-pill span { height: 48px; padding: 0 20px; border-radius: 999px; background: ${C.amberSoft}; color: ${C.amberInk}; font-weight: 700; font-size: 28px;
      display: flex; align-items: center; gap: 8px; }
    #s7-name { position: absolute; left: 0; right: 0; top: 70px; text-align: center; font-family: "Fraunces", serif; font-weight: 700; font-size: 66px;
      color: ${C.roseInk}; letter-spacing: -0.02em; line-height: 1.1; }
    .s7-w { display: inline-block; opacity: 0; margin: 0 .1em; }`;

const body = `
    <div id="s7-wheel"><div id="s7-float">
      <div id="s7-bump">
        <div id="s7-spin">
          <svg width="620" height="620" viewBox="-310 -310 620 620">
        ${slices}
            <path id="s7-win" d="M0 0 L${wx0} ${wy0} A${R} ${R} 0 0 1 ${wx1} ${wy1} Z" fill="#fff"/>
          </svg>
        </div>
        <div id="s7-hub">Girar</div>
      </div>
    </div></div>
    <div id="s7-ptrw"><svg id="s7-ptr" viewBox="0 0 64 72"><path d="M6 6 Q32 -2 58 6 L36 64 Q32 72 28 64 Z" fill="${C.text}"/></svg></div>
    <div id="s7-conf">${confHtml}</div>
    <div id="s7-res"><div id="s7-resf">
      <div id="s7-pill"><span>★ Sorteado!</span></div>
      <div id="s7-name"><span class="s7-w">Padoca</span> <span class="s7-w">da</span> <span class="s7-w">Vila</span></div>
    </div></div>`;

const script = `
      gsap.set("#s7-ptr", { transformOrigin: "50% 12%" });
      // roleta entra (back.out com giro −24° → 0), ponteiro cai, botão aparece
      tl.fromTo("#s7-wheel", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.75, ease: "back.out(1.7)" }, 0.08);
      tl.fromTo("#s7-ptrw", { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "back.out(1.9)" }, 0.42);
      tl.fromTo("#s7-hub", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 0.5);
      tl.to("#s7-hub", { keyframes: { scale: [1, 0.88, 1] }, duration: 0.32, ease: "sine.inOut" }, 0.78);
      // giro
      tl.fromTo("#s7-spin", { rotation: 0 }, { rotation: ${A1}, duration: ${D1}, ease: "power2.in" }, ${T0});
      tl.to("#s7-spin", { rotation: ${A1 + A2}, duration: ${D2}, ease: "power3.out" }, ${T0 + D1});
${tickJs}      tl.fromTo("#s7-float", { y: -4 }, { y: 4, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: 3 }, 1.0);
      // parou: fatia brilha, roda dá um pulinho, confete e resultado
      tl.to("#s7-bump", { keyframes: { scale: [1, 1.04, 1] }, duration: 0.45, ease: "sine.inOut" }, ${T0 + D1 + D2 - 0.02});
      tl.to("#s7-win", { keyframes: { opacity: [0, 0.42, 0.12] }, duration: 0.7, ease: "sine.out" }, ${T0 + D1 + D2});
${confJs}      tl.fromTo("#s7-res", { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, ease: "expo.out" }, 3.5);
      tl.fromTo("#s7-pill", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 3.62);
      tl.fromTo(".s7-w", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.065 }, 3.7);
      // saída
      tl.fromTo("#s7-wheel", { y: 0, scale: 1, opacity: 1 }, { y: -170, scale: 0.85, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.5);
      tl.fromTo("#s7-ptrw", { y: 0, opacity: 1 }, { y: -170, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.5);
      tl.fromTo("#s7-conf", { y: 0, opacity: 1 }, { y: -120, opacity: 0, duration: 0.42, ease: "power3.in" , immediateRender: false}, 4.52);
      tl.fromTo("#s7-res", { y: 0, opacity: 1 }, { y: -140, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.6);`;

export default comp("s7", css, body, script);
