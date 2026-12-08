// Cena 8 (31,2–36 s): "E o ano inteiro guardado". Barras do Resumo sobem e entra o top 3 de pratos.
import { C, SHADOW, comp, dish } from "./lib.mjs";

const meses = "JFMAMJJASOND".split("");
const vis = [2, 3, 1, 4, 3, 2, 5, 4, 3, 6, 3, 2];
const MAXH = 210;
const bars = meses.map((m, i) => `<div class="s8-col"><div class="s8-barw"><i id="s8-b${i}" class="s8-bar${vis[i] === 6 ? " s8-top" : ""}" style="height:${Math.round((vis[i] / 6) * MAXH)}px"></i></div><span${vis[i] === 6 ? ' class="s8-sel"' : ""}>${m}</span></div>`).join("");

const top3 = [
  ["Risoto de funghi", "Cantina Nonna Rosa", "9,5", "risoto", "#f59e0b"],
  ["Temaki de salmão", "Sushi Hanami", "9,5", "sushi", "#a8a29e"],
  ["Pão na chapa", "Padoca da Vila", "9", "padoca", "#c2410c"],
];
const rows = top3.map(([p, l, n, d, cor], i) => `<div id="s8-r${i}" class="s8-row">
          <div id="s8-m${i}" class="s8-med" style="background:${cor}">${i + 1}</div>
          <div class="s8-th">${dish(d, 66)}</div>
          <div class="s8-rt"><div class="s8-rp">${p}</div><div class="s8-rl">${l}</div></div>
          <div id="s8-s${i}" class="s8-sc">${n}</div>
        </div>`).join("\n        ");

const css = `
    #s8-card { position: absolute; left: 80px; top: 446px; width: 920px; height: 850px; }
    #s8-cf { will-change: transform; position: absolute; inset: 0; border-radius: 56px; background: ${C.surface}; box-shadow: ${SHADOW}; border: 1px solid ${C.line}; }
    #s8-head { position: absolute; left: 52px; top: 40px; font-family: "Fraunces", serif; font-weight: 700; font-size: 54px; letter-spacing: -0.02em; }
    #s8-sub { position: absolute; left: 54px; top: 112px; font-size: 27px; font-weight: 600; color: ${C.muted}; }
    #s8-chart { position: absolute; left: 52px; right: 52px; top: 176px; height: 270px; display: flex; justify-content: space-between; }
    .s8-col { width: 52px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .s8-barw { height: ${MAXH + 14}px; display: flex; align-items: flex-end; }
    .s8-bar { display: block; width: 44px; border-radius: 12px 12px 6px 6px; background: #fda4b4; transform-origin: 50% 100%; }
    .s8-bar.s8-top { background: ${C.rose}; }
    .s8-col span { font-size: 25px; font-weight: 700; color: #a39b96; }
    .s8-col span.s8-sel { color: ${C.text}; }
    #s8-peak { position: absolute; left: 560px; top: 138px; height: 46px; padding: 0 16px; border-radius: 999px; background: ${C.text}; color: #fff;
      font-weight: 700; font-size: 25px; display: flex; align-items: center; white-space: nowrap; }
    #s8-lt { position: absolute; left: 54px; top: 478px; font-weight: 800; font-size: 26px; color: ${C.muted}; letter-spacing: .02em; }
    #s8-list { position: absolute; left: 40px; right: 40px; top: 524px; display: flex; flex-direction: column; gap: 10px; }
    .s8-row { height: 92px; border-radius: 28px; background: ${C.fill}; display: flex; align-items: center; gap: 18px; padding: 0 20px 0 16px; }
    .s8-med { width: 48px; height: 48px; border-radius: 50%; color: #fff; font-weight: 800; font-size: 28px; display: grid; place-items: center; flex: none; }
    .s8-th { width: 72px; height: 72px; border-radius: 22px; background: #fff; display: grid; place-items: center; flex: none; }
    .s8-rt { flex: 1; min-width: 0; }
    .s8-rp { font-weight: 800; font-size: 31px; white-space: nowrap; }
    .s8-rl { font-size: 26px; font-weight: 600; color: ${C.muted}; margin-top: 2px; }
    .s8-sc { flex: none; width: 92px; height: 64px; border-radius: 22px; background: ${C.goodSoft}; color: ${C.good}; display: grid; place-items: center;
      font-family: "Fraunces", serif; font-weight: 700; font-size: 34px; }`;

const body = `
    <div id="s8-card" data-layout-allow-safe-zone><div id="s8-cf">
      <div id="s8-head">Resumo 2026</div>
      <div id="s8-sub">38 visitas · 24 lugares</div>
      <div id="s8-chart">${bars}</div>
      <div id="s8-peak">6 visitas em outubro</div>
      <div id="s8-lt">PRATOS FAVORITOS</div>
      <div id="s8-list">
        ${rows}
      </div>
    </div></div>`;

const script = `
      tl.fromTo("#s8-card", { y: 240, opacity: 0, rotation: -3 }, { y: 0, opacity: 1, rotation: 0, duration: 1.0, ease: "expo.out" }, 0.0);
      tl.fromTo(["#s8-head", "#s8-sub"], { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.12 }, 0.25);
      tl.fromTo(".s8-bar", { scaleY: 0 }, { scaleY: 1, duration: 0.9, ease: "expo.out", stagger: 0.055 }, 0.55);
      tl.fromTo("#s8-peak", { scale: 0, rotation: -24, y: 20 }, { scale: 1, rotation: 0, y: 0, duration: 0.6, ease: "back.out(1.9)", transformOrigin: "50% 100%" }, 1.35);
      tl.fromTo("#s8-lt", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out" }, 1.55);
      tl.fromTo(".s8-row", { x: 140, opacity: 0 }, { x: 0, opacity: 1, duration: 0.85, ease: "expo.out", stagger: 0.13 }, 1.7);
      tl.fromTo(".s8-med", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)", stagger: 0.13 }, 1.9);
      tl.fromTo(".s8-sc", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)", stagger: 0.13 }, 2.1);
      tl.fromTo("#s8-cf", { y: -4 }, { y: 4, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 2 }, 1.0);
      tl.fromTo("#s8-card", { y: 0, opacity: 1, scale: 1 }, { y: -200, opacity: 0, scale: 0.94, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.5);`;

export default comp("s8", css, body, script);
