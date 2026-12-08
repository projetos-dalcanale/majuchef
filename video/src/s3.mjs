// Cena 3 (7,2–12 s): "Registra ali na mesa". Nome digitado, "Estou aqui" vira Gonzaga, Santos e a nota acende no 9.
import { C, SHADOW, comp, PIN, tone } from "./lib.mjs";

const NOME = "Cantina Nonna Rosa";
const chars = NOME.split("").map((c, i) => `<span id="s3-ch${i}" class="s3-ch">${c === " " ? "&nbsp;" : c}</span>`).join("");
const grid = Array.from({ length: 10 }, (_, k) => {
  const n = k + 1;
  const [fg, bg] = n >= 8 ? [C.good, C.goodSoft] : n >= 5 ? [C.mid, C.midSoft] : ["#b91c1c", "#fee2e2"];
  return `<div id="s3-n${n}" class="s3-nb"><i id="s3-nl${n}" class="s3-nl" style="background:${n === 9 ? fg : bg}"></i><span id="s3-nm${n}" style="color:${C.muted}">${n}</span><span id="s3-nt${n}" class="s3-nt" style="color:${n === 9 ? "#fff" : fg}">${n}</span></div>`;
}).join("");

const css = `
    #s3-card { position: absolute; left: 90px; top: 462px; width: 900px; height: 790px; }
    #s3-cf { will-change: transform; position: absolute; inset: 0; border-radius: 56px; background: ${C.surface}; border: 1px solid ${C.line}; box-shadow: ${SHADOW}; }
    #s3-grab { position: absolute; left: 410px; top: 18px; width: 80px; height: 9px; border-radius: 5px; background: ${C.fill2}; }
    #s3-head { position: absolute; left: 52px; top: 52px; font-family: "Fraunces", serif; font-weight: 700; font-size: 54px; letter-spacing: -0.02em; }
    .s3-lab { position: absolute; left: 56px; font-weight: 700; font-size: 29px; color: ${C.muted}; }
    #s3-inp { position: absolute; left: 48px; right: 48px; top: 190px; height: 104px; border-radius: 28px; background: ${C.fill};
      border: 3px solid ${C.rose}; display: flex; align-items: center; padding: 0 30px; font-weight: 700; font-size: 44px; white-space: nowrap; }
    .s3-ch { display: none; }
    #s3-caret { display: inline-block; width: 4px; height: 50px; background: ${C.rose}; margin-left: 4px; border-radius: 2px; }
    #s3-here { position: absolute; left: 48px; right: 48px; top: 318px; height: 96px; border-radius: 28px; overflow: hidden; }
    #s3-hbg { position: absolute; inset: 0; background: ${C.fill}; }
    #s3-hbg2 { position: absolute; inset: 0; background: ${C.roseSoft}; opacity: 0; }
    #s3-hl1, #s3-hl2 { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 16px; font-weight: 700; font-size: 34px; }
    #s3-hl2 { color: ${C.roseInk}; }
    #s3-cross { width: 34px; height: 34px; border-radius: 50%; border: 5px solid ${C.text}; position: relative; }
    #s3-cross:after { content: ""; position: absolute; left: 7px; top: 7px; width: 10px; height: 10px; border-radius: 50%; background: ${C.text}; }
    .s3-hw { display: inline-block; opacity: 0; }
    #s3-pin { width: 46px; height: 58px; display: block; }
    #s3-rip1, #s3-rip2 { position: absolute; width: 160px; height: 160px; border-radius: 50%; border: 6px solid ${C.rose}; opacity: 0; }
    #s3-rip1 { left: 370px; top: 286px; } #s3-rip2 { left: 534px; top: 604px; }
    #s3-grid { position: absolute; left: 48px; top: 500px; width: 804px; display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; }
    .s3-nb { position: relative; height: 112px; border-radius: 28px; background: ${C.fill}; display: grid; place-items: center; font-weight: 800; font-size: 42px; }
    .s3-nb span { grid-area: 1 / 1; }
    .s3-nl { position: absolute; inset: 0; border-radius: 28px; opacity: 0; }
    .s3-nt { opacity: 0; position: relative; }`;

const body = `
    <div id="s3-card"><div id="s3-cf">
      <div id="s3-grab"></div>
      <div id="s3-head">Nova visita</div>
      <div class="s3-lab" style="top:146px">Restaurante</div>
      <div id="s3-inp">${chars}<span id="s3-caret"></span></div>
      <div id="s3-here"><div id="s3-hbg"></div><div id="s3-hbg2"></div>
        <div id="s3-hl1"><span id="s3-cross"></span><span>Estou aqui</span></div>
        <div id="s3-hl2"><span id="s3-pinw">${PIN(C.rose, 46, 'id="s3-pin"')}</span><span class="s3-hw">Gonzaga,</span><span class="s3-hw">Santos</span><span class="s3-hw">✓</span></div>
      </div>
      <div class="s3-lab" style="top:450px">Sua nota</div>
      <div id="s3-grid">${grid}</div>
      <div id="s3-rip1"></div><div id="s3-rip2"></div>
    </div></div>`;

let typeJs = "";
NOME.split("").forEach((_, i) => (typeJs += `      tl.set("#s3-ch${i}", { display: "inline" }, ${(0.85 + i * 0.062).toFixed(3)});\n`));
let sweepJs = "";
for (let n = 1; n <= 9; n++) {
  const t = (2.95 + (n - 1) * 0.075).toFixed(3);
  if (n < 9) {
    sweepJs += `      tl.to(["#s3-nl${n}", "#s3-nt${n}"], { keyframes: { opacity: [0, 1, 0] }, duration: 0.3, ease: "sine.inOut" }, ${t});\n`;
  } else {
    sweepJs += `      tl.fromTo("#s3-nm9", { opacity: 1 }, { opacity: 0, duration: 0.12, ease: "power2.in" }, ${t});\n`;
    sweepJs += `      tl.fromTo(["#s3-nl9", "#s3-nt9"], { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "power2.out" }, ${t});\n`;
    sweepJs += `      tl.to("#s3-n9", { keyframes: { scale: [1, 1.16, 1], rotation: [0, -6, 0] }, duration: 0.55, ease: "back.out(1.9)" }, ${t});\n`;
  }
}

const script = `
      tl.fromTo("#s3-card", { y: 240, opacity: 0, rotation: 3 }, { y: 0, opacity: 1, rotation: 0, duration: 1.0, ease: "expo.out" }, 0.0);
      tl.fromTo("#s3-head", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out" }, 0.25);
      tl.fromTo(".s3-lab", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out", stagger: 0.25 }, 0.4);
      tl.fromTo("#s3-inp", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: "expo.out" }, 0.45);
      tl.fromTo("#s3-here", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: "expo.out" }, 0.55);
      tl.fromTo(".s3-nb", { y: 40, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "expo.out", stagger: 0.035 }, 0.7);
      // digitação com cursor piscando
${typeJs}      tl.fromTo("#s3-caret", { opacity: 1 }, { keyframes: { opacity: [1, 1, 0, 0, 1] }, duration: 0.5, ease: "none", repeat: 6 }, 2.0);
      // "Estou aqui": toque, o fundo fica rosa, o pino cai e entra o bairro
      tl.fromTo("#s3-rip1", { scale: 0.2, opacity: 0.9 }, { scale: 1.5, opacity: 0, duration: 0.6, ease: "expo.out", immediateRender: false }, 2.05);
      tl.to("#s3-here", { keyframes: { scale: [1, 0.96, 1] }, duration: 0.3, ease: "sine.inOut" }, 2.05);
      tl.fromTo("#s3-hbg2", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, 2.12);
      tl.fromTo("#s3-hl1", { y: 0, opacity: 1, filter: "blur(0px)" }, { y: -30, opacity: 0, filter: "blur(6px)", duration: 0.32, ease: "power3.in", immediateRender: false }, 2.1);
      tl.fromTo("#s3-pinw", { y: -90, scale: 0, rotation: -24 }, { y: 0, scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 2.3);
      tl.fromTo(".s3-hw", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.065 }, 2.4);
      // nota: o brilho corre de 1 a 9 e fica no 9
${sweepJs}      tl.fromTo("#s3-rip2", { scale: 0.2, opacity: 0.9 }, { scale: 1.5, opacity: 0, duration: 0.6, ease: "expo.out", immediateRender: false }, 3.55);
      tl.fromTo("#s3-cf", { y: -4 }, { y: 4, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 2 }, 1.0);
      tl.fromTo("#s3-card", { y: 0, opacity: 1 }, { y: -220, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 4.5);`;

export default comp("s3", css, body, script);
