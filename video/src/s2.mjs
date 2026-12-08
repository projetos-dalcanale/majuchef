// Cena 2 (3,6–7,2 s): logo MajuChef + celular sobe com a lista; no fim a câmera mergulha na tela.
import { C, SHADOW, comp, icon, dish, tone, nota } from "./lib.mjs";

const cards = [
  ["Cantina Nonna Rosa", "Gonzaga, Santos · há 2 dias", 9, "risoto"],
  ["Sushi Hanami", "Boqueirão, Santos · 3 visitas", 9.5, "sushi"],
  ["Padoca da Vila", "Vila Mathias · café da manhã", 8, "padoca"],
  ["Burguer do Porto", "Ponta da Praia · 2 visitas", 7, "burguer"],
  ["Açaí da Orla", "Embaré, Santos · há 1 semana", 8.5, "acai"],
];

const cardHtml = cards
  .map(([nome, meta, n, d], i) => {
    const [fg, bg] = tone(n);
    return `        <div class="s2-card" id="s2-card${i}">
          <div class="s2-thumb" style="background:${i % 2 ? C.amberSoft : C.roseSoft}">${dish(d, 50)}</div>
          <div class="s2-info"><div class="s2-ct">${nome}</div><div class="s2-cm">${meta}</div></div>
          <div class="s2-score" style="color:${fg};background:${bg}">${nota(n)}</div>
        </div>`;
  })
  .join("\n");

const letters = "MajuChef".split("").map((l) => `<span class="s2-l">${l}</span>`).join("");

const css = `
    #s2-lock { position: absolute; left: 0; top: 232px; width: 1080px; height: 130px; }
    #s2-ico { position: absolute; left: 236px; top: 6px; width: 118px; height: 118px; }
    #s2-icoin { width: 118px; height: 118px; filter: drop-shadow(0 18px 26px rgba(225,29,72,.35)); }
    #s2-name { position: absolute; left: 380px; top: 0; height: 130px; display: flex; align-items: center;
      font-family: "Fraunces", serif; font-weight: 700; font-size: 104px; letter-spacing: -0.02em; color: ${C.roseInk}; white-space: nowrap; }
    .s2-l { display: inline-block; opacity: 0; }
    #s2-cam { position: absolute; inset: 0; }
    #s2-phone { position: absolute; left: 340px; top: 470px; width: 400px; height: 830px; }
    #s2-float { position: absolute; inset: 0; border-radius: 66px; background: #2b2523; padding: 14px;
      box-shadow: 0 50px 90px -40px rgba(80,30,40,.55), inset 0 0 0 2px #4a403d; }
    #s2-screen { position: relative; width: 372px; height: 802px; border-radius: 52px; overflow: hidden;
      background: radial-gradient(120% 40% at 50% 0%, ${C.roseSoft}, rgba(253,241,244,0) 70%), ${C.bg}; }
    #s2-ui { position: absolute; inset: 0; }
    #s2-island { position: absolute; left: 131px; top: 12px; width: 110px; height: 32px; border-radius: 16px; background: #1b1716; }
    #s2-time { position: absolute; left: 34px; top: 16px; font-weight: 700; font-size: 15px; }
    #s2-top { position: absolute; left: 20px; right: 20px; top: 58px; display: flex; align-items: center; justify-content: space-between; }
    #s2-brand { display: flex; align-items: center; gap: 9px; font-family: "Fraunces", serif; font-weight: 700; font-size: 20px; color: ${C.roseInk}; }
    #s2-brand svg { border-radius: 9px; }
    #s2-av { width: 38px; height: 38px; border-radius: 50%; background: ${C.surface}; box-shadow: ${SHADOW}; display: grid; place-items: center; }
    #s2-av i { width: 16px; height: 16px; border-radius: 50%; background: ${C.rose}; display: block; }
    #s2-title { position: absolute; left: 20px; top: 112px; font-family: "Fraunces", serif; font-weight: 700; font-size: 32px; letter-spacing: -0.02em; }
    #s2-sub { position: absolute; left: 20px; top: 156px; font-size: 14px; color: ${C.muted}; }
    #s2-search { position: absolute; left: 20px; right: 20px; top: 190px; height: 42px; border-radius: 14px; background: ${C.surface};
      border: 1px solid ${C.line}; display: flex; align-items: center; gap: 10px; padding: 0 14px; font-size: 14px; color: #8f8782; }
    #s2-search b { width: 13px; height: 13px; border-radius: 50%; border: 2.5px solid #a39b96; display: block; }
    #s2-chips { position: absolute; left: 20px; top: 244px; display: flex; gap: 7px; }
    .s2-chip { height: 32px; padding: 0 13px; border-radius: 999px; display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600;
      background: ${C.surface}; border: 1px solid ${C.line}; color: ${C.muted}; }
    .s2-chip.on { background: ${C.text}; color: ${C.bg}; border-color: transparent; }
    .s2-chip i { width: 8px; height: 8px; border-radius: 50%; background: ${C.good}; display: block; }
    #s2-list { position: absolute; left: 16px; right: 16px; top: 290px; display: flex; flex-direction: column; gap: 10px; }
    .s2-card { height: 86px; border-radius: 22px; background: ${C.surface}; border: 1px solid ${C.line}; box-shadow: 0 1px 2px rgba(80,30,40,.05), 0 8px 24px -12px rgba(80,30,40,.18);
      display: flex; align-items: center; gap: 12px; padding: 0 12px; opacity: 0; }
    .s2-thumb { width: 60px; height: 60px; border-radius: 18px; display: grid; place-items: center; flex: none; }
    .s2-info { flex: 1; min-width: 0; }
    .s2-ct { font-weight: 700; font-size: 15.5px; white-space: nowrap; }
    .s2-cm { font-size: 12px; color: ${C.muted}; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .s2-score { flex: none; width: 48px; height: 48px; border-radius: 16px; display: grid; place-items: center; font-family: "Fraunces", serif; font-weight: 700; font-size: 18px; }
    #s2-tab { position: absolute; left: 0; right: 0; bottom: 0; height: 84px; background: rgba(255,255,255,.92); border-top: 1px solid ${C.line};
      display: grid; grid-template-columns: 1fr 84px 1fr; align-items: start; padding-top: 12px; }
    .s2-tabi { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; color: #8f8782; }
    .s2-tabi i { width: 22px; height: 20px; border-radius: 6px; background: currentColor; display: block; opacity: .85; }
    .s2-tabi.on { color: ${C.rose}; }
    #s2-fab { justify-self: center; width: 58px; height: 58px; margin-top: -30px; border-radius: 50%; background: ${C.rose}; border: 4px solid ${C.bg};
      box-shadow: 0 10px 22px -8px ${C.rose}; display: grid; place-items: center; color: #fff; font-size: 34px; font-weight: 500; line-height: 1; }`;

const body = `
    <div id="s2-lock">
      <div id="s2-ico"><div id="s2-icoin">${icon("s2i", 118)}</div></div>
      <div id="s2-name">${letters}</div>
    </div>
    <div id="s2-cam">
      <div id="s2-phone">
        <div id="s2-float">
          <div id="s2-screen">
            <div id="s2-ui">
              <div id="s2-island"></div><div id="s2-time">9:41</div>
              <div id="s2-top"><div id="s2-brand">${icon("s2b", 30)}MajuChef</div><div id="s2-av"><i></i></div></div>
              <div id="s2-title">Visitados</div>
              <div id="s2-sub">24 lugares · 38 visitas</div>
              <div id="s2-search"><b></b>Buscar lugar ou prato</div>
              <div id="s2-chips"><div class="s2-chip on">Todos</div><div class="s2-chip">♥ Favoritos</div><div class="s2-chip"><i></i>Nota 8+</div></div>
              <div id="s2-list">
${cardHtml}
              </div>
              <div id="s2-tab"><div class="s2-tabi on"><i></i>Visitados</div><div id="s2-fab">+</div><div class="s2-tabi"><i></i>Quero visitar</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

const script = `
      gsap.set("#s2-cam", { transformOrigin: "540px 885px" });
      // logo: ícone entra girando no centro, desliza para a esquerda e o nome entra letra a letra
      tl.fromTo("#s2-icoin", { scale: 0, rotation: -24 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" }, 0.1);
      tl.fromTo("#s2-ico", { x: 245 }, { x: 0, duration: 0.6, ease: "expo.inOut" }, 0.62);
      tl.fromTo(".s2-l", { y: 34, opacity: 0, filter: "blur(9px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, ease: "expo.out", stagger: 0.035 }, 0.82);
      // celular sobe
      tl.fromTo("#s2-phone", { y: 980, rotation: 7 }, { y: 0, rotation: 0, duration: 1.05, ease: "expo.out" }, 1.15);
      tl.fromTo(".s2-card", { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.08 }, 1.5);
      tl.fromTo("#s2-float", { y: -4 }, { y: 4, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: 1 }, 2.0);
      // saída do logo (mais rápida, para cima)
      tl.fromTo(".s2-l", { y: 0, opacity: 1, filter: "blur(0px)" }, { y: -24, opacity: 0, filter: "blur(7px)", duration: 0.42, ease: "power3.in", stagger: 0.03, immediateRender: false }, 2.95);
      tl.fromTo("#s2-ico", { y: 0, scale: 1, opacity: 1 }, { y: -40, scale: 0.6, opacity: 0, duration: 0.42, ease: "power3.in", immediateRender: false }, 3.05);
      // a câmera mergulha na tela
      tl.fromTo("#s2-cam", { scale: 1, y: 0 }, { scale: 3.7, y: 75, duration: 1.05, ease: "expo.inOut", immediateRender: false }, 3.0);
      tl.fromTo("#s2-ui", { opacity: 1 }, { opacity: 0, duration: 0.45, ease: "power2.in", immediateRender: false }, 3.3);
      tl.fromTo("#s2-phone", { opacity: 1 }, { opacity: 0, duration: 0.3, ease: "power2.inOut", immediateRender: false }, 3.95);`;

export default comp("s2", css, body, script);
