// Cena 1 (0–3,6 s): "Onde foi aquele risoto mesmo?" Avatares coçando a cabeça, risoto com "?" e pinos caindo.
import { C, comp, avatar, dish, PIN } from "./lib.mjs";

const pins = [
  [150, 520, C.rose, -14], [880, 560, C.amber, 12], [300, 860, C.amber, -8], [780, 880, C.rose, 10], [560, 1180, C.rose, -6],
];

const css = `
    #s1-plate { position: absolute; left: 375px; top: 500px; width: 330px; height: 330px; }
    #s1-platef { will-change: transform; position: absolute; inset: 0; filter: drop-shadow(0 30px 36px rgba(80,30,40,.25)); }
    #s1-q { position: absolute; left: 650px; top: 410px; width: 140px; height: 180px; font-family: "Fraunces", serif; font-weight: 700;
      font-size: 190px; line-height: 180px; color: ${C.rose}; text-align: center; }
    #s1-qf { display: block; }
    .s1-av { position: absolute; top: 930px; width: 270px; height: 324px; }
    #s1-avM { left: 120px; } #s1-avN { left: 690px; }
    .s1-sq { position: absolute; width: 70px; height: 90px; font-family: "Fraunces", serif; font-weight: 700; font-size: 84px; line-height: 90px; text-align: center; }
    #s1-sqM { left: 330px; top: 860px; color: #b45309; } #s1-sqN { left: 680px; top: 860px; color: ${C.rose}; }
    .s1-pin { position: absolute; width: 76px; height: 95px; }
    .s1-pin svg { filter: drop-shadow(0 10px 10px rgba(80,30,40,.25)); }`;

const body = `
    <div id="s1-plate"><div id="s1-platef">${dish("risoto", 330)}</div></div>
    <div id="s1-q"><span id="s1-qf">?</span></div>
    ${pins.map(([x, y, c], i) => `<div id="s1-p${i}" class="s1-pin" style="left:${x - 38}px;top:${y - 95}px">${PIN(c, 76)}</div>`).join("\n    ")}
    <div id="s1-avM" class="s1-av">${avatar("s1m", "matheus", 270)}</div>
    <div id="s1-avN" class="s1-av">${avatar("s1n", "naju", 270)}</div>
    <div id="s1-sqM" class="s1-sq">?</div>
    <div id="s1-sqN" class="s1-sq">?</div>`;

const pinJs = pins
  .map(([, , , rot], i) => {
    const t = (1.25 + i * 0.13).toFixed(2);
    return `      tl.fromTo("#s1-p${i}", { y: -900, rotation: ${rot * 3}, opacity: 0 }, { y: 0, rotation: ${rot}, opacity: 1, duration: 0.85, ease: "back.out(1.4)" }, ${t});`;
  })
  .join("\n");

const script = `
      gsap.set("#s1m-armR", { svgOrigin: "138 168", smoothOrigin: false });
      gsap.set("#s1n-armL", { svgOrigin: "62 168", smoothOrigin: false });
      // risoto entra girando, "?" aparece por cima
      tl.fromTo("#s1-plate", { scale: 0.3, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.85, ease: "back.out(1.7)" }, 0);
      tl.fromTo("#s1-platef", { y: -5, rotation: -2 }, { y: 5, rotation: 2, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0.95);
      tl.fromTo("#s1-q", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 1.0);
      tl.fromTo("#s1-qf", { rotation: -8 }, { rotation: 8, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: 2 }, 1.6);
      // avatares sobem e coçam a cabeça
      tl.fromTo("#s1-avM", { y: 360, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out" }, 0.38);
      tl.fromTo("#s1-avN", { y: 360, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out" }, 0.5);
      tl.fromTo("#s1m-armR", { rotation: 0 }, { rotation: -160, duration: 0.55, ease: "back.out(1.9)" }, 0.95);
      tl.fromTo("#s1n-armL", { rotation: 0 }, { rotation: 160, duration: 0.55, ease: "back.out(1.9)" }, 1.08);
      tl.fromTo("#s1m-armR", { rotation: -160 }, { rotation: -170, duration: 0.13, ease: "sine.inOut", yoyo: true, repeat: 11, immediateRender: false }, 1.5);
      tl.fromTo("#s1n-armL", { rotation: 160 }, { rotation: 170, duration: 0.13, ease: "sine.inOut", yoyo: true, repeat: 11, immediateRender: false }, 1.63);
      tl.fromTo("#s1-sqM", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 1.45);
      tl.fromTo("#s1-sqN", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 1.6);
      // pinos caem espalhados (onde foi mesmo?)
${pinJs}
      // saída
      tl.fromTo(".s1-pin", { y: 0, opacity: 1 }, { y: -140, opacity: 0, duration: 0.42, ease: "power3.in", stagger: 0.03, immediateRender: false }, 3.22);
      tl.fromTo("#s1-q", { y: 0, opacity: 1 }, { y: -140, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 3.3);
      tl.fromTo("#s1-plate", { y: 0, scale: 1, opacity: 1 }, { y: -160, scale: 0.7, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 3.34);
      tl.fromTo([".s1-sq"], { y: 0, opacity: 1 }, { y: -100, opacity: 0, duration: 0.4, ease: "power3.in", immediateRender: false }, 3.3);
      tl.fromTo("#s1-avM", { y: 0, opacity: 1 }, { y: 380, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 3.36);
      tl.fromTo("#s1-avN", { y: 0, opacity: 1 }, { y: 380, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 3.42);`;

export default comp("s1", css, body, script);
