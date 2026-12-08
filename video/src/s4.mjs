// Cena 4 (12–16,8 s): "Cada um dá a sua nota". Matheus 9, Naju com cadeado que abre no 8; as duas viram o selo 8,5.
import { C, SHADOW, comp, avatar, LOCK } from "./lib.mjs";

const card = (k, nome, who, x, badge) => `
    <div id="s4-c${k}" class="s4-card" style="left:${x}px">
      <div id="s4-cf${k}" class="s4-cf">
        <div id="s4-av${k}" class="s4-av">${avatar(`s4${k}`, who, 150)}</div>
        <div id="s4-nm${k}" class="s4-nm">${nome}</div>
        <div id="s4-b${k}" class="s4-badge">${badge}</div>
      </div>
    </div>`;

// selo recortado (16 ondas) em volta do centro
const R = 145, r = 132, N = 16;
let d = "";
for (let i = 0; i <= N * 2; i++) {
  const a = (Math.PI * i) / N;
  const rr = i % 2 ? r : R;
  d += `${i ? "L" : "M"}${(rr * Math.sin(a)).toFixed(1)} ${(-rr * Math.cos(a)).toFixed(1)} `;
}

const css = `
    .s4-card { position: absolute; top: 470px; width: 450px; height: 440px; }
    .s4-cf { will-change: transform; position: absolute; inset: 0; border-radius: 48px; background: ${C.surface}; border: 1px solid ${C.line}; box-shadow: ${SHADOW}; }
    .s4-av { position: absolute; left: 150px; top: 22px; width: 150px; height: 180px; }
    .s4-nm { position: absolute; left: 0; right: 0; top: 206px; text-align: center; font-weight: 700; font-size: 40px; letter-spacing: -0.01em; }
    .s4-badge { position: absolute; left: 130px; top: 282px; width: 190px; height: 128px; }
    .s4-bin { position: absolute; inset: 0; border-radius: 38px; display: grid; place-items: center; font-family: "Fraunces", serif; font-weight: 700; font-size: 84px; }
    #s4-bin9 { background: ${C.goodSoft}; color: ${C.good}; }
    #s4-binL { background: ${C.amberSoft}; }
    #s4-binG { background: ${C.goodSoft}; color: ${C.good}; opacity: 0; }
    #s4-lockw { position: absolute; left: 55px; top: 18px; width: 80px; height: 80px; }
    #s4-n8 { position: absolute; inset: 0; display: grid; place-items: center; font-family: "Fraunces", serif; font-weight: 700; font-size: 84px; color: ${C.good}; opacity: 0; }
    .s4-fly { position: absolute; top: 752px; width: 190px; height: 128px; border-radius: 38px; display: grid; place-items: center;
      background: ${C.goodSoft}; color: ${C.good}; font-family: "Fraunces", serif; font-weight: 700; font-size: 84px; opacity: 0; }
    #s4-selo { position: absolute; left: 380px; top: 935px; width: 320px; height: 320px; }
    #s4-selof { position: absolute; inset: 0; }
    #s4-selo svg { position: absolute; inset: 0; filter: drop-shadow(0 24px 30px rgba(4,120,87,.35)); }
    #s4-val { position: absolute; inset: 0; display: grid; place-items: center; font-family: "Fraunces", serif; font-weight: 700; font-size: 124px; color: #fff; letter-spacing: -0.03em; padding-bottom: 6px; }
    #s4-shine { position: absolute; left: 20px; top: 20px; width: 280px; height: 280px; border-radius: 50%; overflow: hidden; }
    #s4-shinebar { position: absolute; left: -60px; top: -40px; width: 60px; height: 380px; background: linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.55), rgba(255,255,255,0)); transform-origin: 50% 50%; }
    #s4-pill { position: absolute; left: 0; right: 0; top: 1262px; display: flex; justify-content: center; }
    #s4-pill span { height: 56px; padding: 0 28px; border-radius: 999px; background: ${C.surface}; box-shadow: ${SHADOW}; display: flex; align-items: center; gap: 12px;
      font-weight: 700; font-size: 28px; color: ${C.good}; }
    #s4-pill i { width: 14px; height: 14px; border-radius: 50%; background: ${C.good}; display: block; }`;

const body = `
${card("M", "Matheus", "matheus", 70, `<div id="s4-bin9" class="s4-bin">9</div>`)}
${card("N", "Naju", "naju", 560, `<div id="s4-binL" class="s4-bin"></div><div id="s4-binG" class="s4-bin"></div>
        <div id="s4-lockw">${LOCK("s4l", 80)}</div><div id="s4-n8">8</div>`)}
    <div id="s4-f9" class="s4-fly" data-layout-allow-overlap style="left:200px">9</div>
    <div id="s4-f8" class="s4-fly" data-layout-allow-overlap style="left:690px">8</div>
    <div id="s4-selo"><div id="s4-selof">
      <svg width="320" height="320" viewBox="-160 -160 320 320"><path d="${d}Z" fill="${C.good}"/><circle r="112" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4"/></svg>
      <div id="s4-shine"><div id="s4-shinebar"></div></div>
      <div id="s4-val">8,5</div>
    </div></div>
    <div id="s4-pill" data-layout-allow-safe-zone><span><i></i>nota do casal</span></div>`;

const script = `
      gsap.set("#s4l-shackle", { svgOrigin: "70 48", smoothOrigin: false });
      gsap.set(["#s4M-armL", "#s4N-armL"], { svgOrigin: "62 168", smoothOrigin: false });
      gsap.set(["#s4M-armR", "#s4N-armR"], { svgOrigin: "138 168", smoothOrigin: false });
      // cards entram defasados, levemente girados
      tl.fromTo("#s4-cM", { y: 170, opacity: 0, rotation: -7 }, { y: 0, opacity: 1, rotation: -2, duration: 0.95, ease: "expo.out" }, 0.0);
      tl.fromTo("#s4-cN", { y: 170, opacity: 0, rotation: 7 }, { y: 0, opacity: 1, rotation: 2, duration: 0.95, ease: "expo.out" }, 0.13);
      tl.fromTo("#s4-avM", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)", transformOrigin: "50% 90%" }, 0.35);
      tl.fromTo("#s4-avN", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)", transformOrigin: "50% 90%" }, 0.48);
      tl.fromTo("#s4-nmM", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out" }, 0.58);
      tl.fromTo("#s4-nmN", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out" }, 0.645);
      tl.fromTo("#s4-bM", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 0.85);
      tl.fromTo("#s4-bN", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 1.0);
      // flutuação leve dos cards na pausa
      tl.fromTo("#s4-cfM", { y: -3 }, { y: 3, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 2 }, 0.9);
      tl.fromTo("#s4-cfN", { y: 3 }, { y: -3, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 2 }, 1.0);
      // o cadeado balança e abre no 8
      tl.to("#s4-lockw", { keyframes: { rotation: [0, -10, 10, -7, 7, 0] }, duration: 0.55, ease: "sine.inOut" }, 1.5);
      tl.fromTo("#s4l-shackle", { y: 0 }, { y: -12, duration: 0.22, ease: "power2.out" }, 2.1);
      tl.fromTo("#s4l-shackle", { rotation: 0 }, { rotation: 34, duration: 0.45, ease: "back.out(1.9)" }, 2.22);
      tl.fromTo("#s4-lockw", { scale: 1, y: 0, opacity: 1 }, { scale: 0.35, y: -14, opacity: 0, duration: 0.3, ease: "power3.in", immediateRender: false }, 2.55);
      tl.fromTo("#s4-binG", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, 2.62);
      tl.fromTo("#s4-n8", { scale: 0, rotation: -24, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: "back.out(1.9)" }, 2.7);
      // os dois comemoram
      tl.fromTo("#s4M-armL", { rotation: 0 }, { rotation: 140, duration: 0.6, ease: "back.out(1.9)" }, 2.78);
      tl.fromTo("#s4N-armR", { rotation: 0 }, { rotation: -140, duration: 0.6, ease: "back.out(1.9)" }, 2.86);
      // as duas notas viram o selo 8,5
      tl.fromTo(".s4-fly", { opacity: 0 }, { opacity: 1, duration: 0.05, ease: "none" }, 3.05);
      tl.fromTo("#s4-f9", { x: 0, y: 0, scale: 1 }, { x: 245, y: 279, scale: 0.5, duration: 0.62, ease: "expo.inOut" }, 3.08);
      tl.fromTo("#s4-f8", { x: 0, y: 0, scale: 1 }, { x: -245, y: 279, scale: 0.5, duration: 0.62, ease: "expo.inOut" }, 3.13);
      tl.fromTo(".s4-fly", { opacity: 1 }, { opacity: 0, duration: 0.16, ease: "power2.in", immediateRender: false }, 3.58);
      tl.fromTo("#s4-selo", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.65, ease: "back.out(1.9)" }, 3.55);
      tl.fromTo("#s4-shinebar", { x: 0, rotation: 20 }, { x: 420, rotation: 20, duration: 0.7, ease: "power2.inOut" }, 3.95);
      tl.fromTo("#s4-pill", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out" }, 3.8);
      tl.fromTo("#s4-selof", { y: 0 }, { y: -5, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 1 }, 4.0);
      // saída: tudo sobe rápido
      tl.fromTo("#s4-cM", { y: 0, opacity: 1 }, { y: -160, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.5);
      tl.fromTo("#s4-cN", { y: 0, opacity: 1 }, { y: -160, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.56);
      tl.fromTo("#s4-pill", { y: 0, opacity: 1 }, { y: -40, opacity: 0, duration: 0.4, ease: "power3.in", immediateRender: false }, 4.6);
      tl.fromTo("#s4-selo", { scale: 1, y: 0, opacity: 1 }, { scale: 0.7, y: -120, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.66);`;

export default comp("s4", css, body, script);
