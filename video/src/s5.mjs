// Cena 5 (16,8–21,6 s): "Toda foto guardada". Fotos de pratos caem e formam o álbum; uma cresce: "Sushi Hanami".
import { C, SHADOW, comp, dish } from "./lib.mjs";

const fotos = [
  ["risoto", C.roseSoft], ["sushi", "#e0f2fe"], ["burguer", C.amberSoft],
  ["acai", "#ede9fe"], ["pastel", C.midSoft], ["padoca", C.goodSoft],
];
const T = 290, G = 22, X0 = 83, Y0 = 470;
const pos = (i) => [X0 + (i % 3) * (T + G), Y0 + Math.floor(i / 3) * (T + G)];
const ordem = [4, 0, 5, 2, 3, 1]; // ordem em que caem (o sushi por último)
const rot = [-18, 14, -10, 22, -16, 12];

const tiles = fotos.map(([d, bg], i) => {
  const [x, y] = pos(i);
  return `<div id="s5-t${i}" class="s5-t" style="left:${x}px;top:${y}px"><div id="s5-tf${i}" class="s5-tf" style="background:${bg}">
        <i class="s5-sh"></i>${dish(d, 220, 'class="s5-d"')}</div></div>`;
}).join("\n    ");

// o sushi (posição 1) cresce até o centro
const [sx, sy] = pos(1);
const dx = 540 - (sx + T / 2), dy = 800 - (sy + T / 2);

const css = `
    .s5-t { position: absolute; width: ${T}px; height: ${T}px; }
    .s5-tf { will-change: transform; position: absolute; inset: 0; border-radius: 36px; overflow: hidden; box-shadow: ${SHADOW}; border: 8px solid #fff; }
    .s5-sh { position: absolute; left: 50px; top: 196px; width: 180px; height: 40px; border-radius: 50%; background: rgba(80,30,40,.12); filter: blur(6px); }
    .s5-d { position: absolute; left: 27px; top: 27px; }
    #s5-t1 { z-index: 3; }
    #s5-cap { position: absolute; left: 170px; top: 1090px; width: 740px; height: 190px; z-index: 4; }
    #s5-capf { position: absolute; inset: 0; border-radius: 44px; background: ${C.surface}; box-shadow: ${SHADOW}; border: 1px solid ${C.line}; }
    #s5-name { position: absolute; left: 44px; top: 34px; font-family: "Fraunces", serif; font-weight: 700; font-size: 62px; letter-spacing: -0.02em; }
    .s5-w { display: inline-block; opacity: 0; }
    #s5-meta { position: absolute; left: 46px; top: 120px; font-size: 28px; font-weight: 600; color: ${C.muted}; }
    #s5-score { position: absolute; right: 36px; top: 44px; width: 118px; height: 104px; border-radius: 30px; background: ${C.goodSoft}; color: ${C.good};
      display: grid; place-items: center; font-family: "Fraunces", serif; font-weight: 700; font-size: 50px; }`;

const body = `
    ${tiles}
    <div id="s5-cap"><div id="s5-capf">
      <div id="s5-name"><span class="s5-w">Sushi</span> <span class="s5-w">Hanami</span></div>
      <div id="s5-meta">Boqueirão, Santos · 3 visitas</div>
      <div id="s5-score">9,5</div>
    </div></div>`;

let fallJs = "";
ordem.forEach((i, k) => {
  const t = (0.05 + k * 0.11).toFixed(2);
  fallJs += `      tl.fromTo("#s5-t${i}", { y: -1100, x: ${(i % 3 - 1) * 60}, rotation: ${rot[i]}, opacity: 1 }, { y: 0, x: 0, rotation: ${(rot[i] / 8).toFixed(1)}, duration: 0.95, ease: "expo.out" }, ${t});\n`;
});

const script = `
${fallJs}      // flutuação leve das fotos
      tl.fromTo(".s5-tf", { y: -3 }, { y: 3, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: 1, stagger: 0.07 }, 1.1);
      // as outras recuam e o sushi cresce até o centro
      tl.to(["#s5-t0", "#s5-t2", "#s5-t3", "#s5-t4", "#s5-t5"], { scale: 0.9, opacity: 0.28, duration: 0.8, ease: "expo.inOut", stagger: 0.03 }, 2.3);
      tl.to("#s5-t1", { x: ${dx}, y: ${dy}, scale: 1.72, rotation: -2, duration: 0.85, ease: "expo.inOut" }, 2.3);
      tl.fromTo("#s5-cap", { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, ease: "expo.out" }, 2.95);
      tl.fromTo(".s5-w", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.065 }, 3.05);
      tl.fromTo("#s5-meta", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out" }, 3.2);
      tl.fromTo("#s5-score", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 3.25);
      // saída
      tl.to(["#s5-t0", "#s5-t2", "#s5-t3", "#s5-t4", "#s5-t5"], { y: -200, opacity: 0, duration: 0.42, ease: "power3.in", stagger: 0.02 }, 4.45);
      tl.to("#s5-t1", { y: ${dy - 200}, opacity: 0, scale: 1.5, duration: 0.42, ease: "power3.in" }, 4.55);
      tl.fromTo("#s5-cap", { y: 0, opacity: 1 }, { y: -150, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.6);`;

export default comp("s5", css, body, script);
