// Compartilhar: recomendação em imagem (canvas) ou texto.
import { tell } from './dialogo.js';
import { estado } from './estado.js';
import { cld } from './fotos.js';
import { bestDishes, groupVisits } from './lista.js';
import { fmtNota, getEntryAvgNota, notaTone, notaVista, parseNota, pratosDe, toneOf } from './notas.js';
import { fold, getMapsUrl, normalizeName, toast } from './util.js';
import { textoLocal } from './valor-local.js';

// Compartilha o lugar inteiro: pratos de todas as visitas, observação e endereço mais recentes
export const shareLugar = (key) => {
    const g = groupVisits(estado.entries).find(x => x.key === key);
    if (g) shareEntry(null, { restaurante: g.nome, tipo: g.tipo, preco: g.preco, bairro: g.bairro, cidade: g.cidade, pratos: bestDishes(g.visits), obs: g.obs, endereco: g.endereco, media: g.avg, fotos: g.fotos });
};

// Compartilhar (card ou visita): abre a escolha "Como imagem" / "Como texto"
export const shareEntry = (id, dados) => {
    let en = dados;
    if (!en) {
        const v = estado.entries.find(e => e.id === id);
        if (!v) return;
        const g = groupVisits(estado.entries).find(x => x.key === (normalizeName(v.restaurante) || 'id:' + v.id));
        const fotos = Array.isArray(v.fotos) && v.fotos.length ? v.fotos : (g ? g.fotos : []);
        en = { ...v, media: getEntryAvgNota(v), fotos };
    }
    abrirCompartilhar(en);
};

// ===================== RECOMENDAÇÃO EM IMAGEM =====================
// JPEG 1080×1350 feito num canvas no próprio celular. Nunca leva o valor gasto
// nem nota em segredo (tudo passa por notaVista / média já calculada com ela).
export const IMG_W = 1080, IMG_H = 1350, IMG_FOTO_H = 700;
export const IMG_RECOMENDA = 'c_fill,g_auto,w_1080,h_720,q_auto,f_jpg';
export const TONS_IMG = { 'tone-good': ['#dcfce7', '#166534'], 'tone-mid': ['#fef3c7', '#92400e'], 'tone-bad': ['#ffe4e6', '#be123c'], 'tone-none': ['#f5f5f4', '#57534e'] };
export const F_TITULO = 'Fraunces, Georgia, serif', F_TEXTO = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
export const fontesProntas = () => Promise.race([
    Promise.all([`700 64px ${F_TITULO}`, `600 36px ${F_TEXTO}`, `700 32px ${F_TEXTO}`].map(f => document.fonts.load(f))).catch(() => null),
    new Promise(r => setTimeout(r, 2000))
]);
export const carregarFoto = (url) => new Promise((res) => {
    if (!url) return res(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const t = setTimeout(() => res(null), 6000);
    img.onload = () => { clearTimeout(t); res(img); };
    img.onerror = () => { clearTimeout(t); res(null); };
    img.src = cld(url, IMG_RECOMENDA);
});
export const caminhoRedondo = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
};
// corta com "…" até caber (ou força as reticências quando sobrou texto)
export const ajustarLinha = (ctx, t, largura, reticencias) => {
    if (!reticencias && ctx.measureText(t).width <= largura) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > largura) t = t.slice(0, -1);
    return t.trimEnd() + '…';
};
export const quebrarLinhas = (ctx, texto, largura, maxLinhas) => {
    const linhas = [];
    let atual = '';
    String(texto || '').split(/\s+/).filter(Boolean).forEach(p => {
        const t = atual ? `${atual} ${p}` : p;
        if (!atual || ctx.measureText(t).width <= largura) atual = t;
        else { linhas.push(atual); atual = p; }
    });
    if (atual) linhas.push(atual);
    const sobrou = linhas.length > maxLinhas;
    return linhas.slice(0, maxLinhas).map((l, i) => ajustarLinha(ctx, l, largura, sobrou && i === maxLinhas - 1));
};
export const desenharRecomendacao = (en, foto) => {
    const canvas = document.createElement('canvas');
    canvas.width = IMG_W; canvas.height = IMG_H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fdf1f4';
    ctx.fillRect(0, 0, IMG_W, IMG_H);
    // foto (cobre a área) ou fundo nas cores do app
    if (foto) {
        const esc = Math.max(IMG_W / foto.naturalWidth, IMG_FOTO_H / foto.naturalHeight);
        const w = foto.naturalWidth * esc, h = foto.naturalHeight * esc;
        ctx.drawImage(foto, (IMG_W - w) / 2, (IMG_FOTO_H - h) / 2, w, h);
    } else {
        const grad = ctx.createLinearGradient(0, 0, IMG_W, IMG_FOTO_H);
        grad.addColorStop(0, '#e11d48'); grad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, IMG_W, IMG_FOTO_H);
        ctx.globalAlpha = 0.9;
        ctx.font = '180px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🍽️', IMG_W / 2, 310);
        ctx.globalAlpha = 1;
    }
    // cartão branco
    const CX = 48, CY = 620, CW = IMG_W - 96, CH = IMG_H - CY - 48, PAD = 56;
    const X = CX + PAD, LARG = CW - 2 * PAD;
    ctx.save();
    ctx.shadowColor = 'rgba(80, 30, 40, .22)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#ffffff';
    caminhoRedondo(ctx, CX, CY, CW, CH, 44);
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    let y = CY + PAD;
    // selo da média do casal
    const media = typeof en.media === 'number' ? en.media : null;
    const SELO = 132;
    let largNome = LARG;
    if (media !== null) {
        const [bg, fg] = TONS_IMG[toneOf(media)];
        const sx = CX + CW - PAD - SELO;
        ctx.fillStyle = bg;
        caminhoRedondo(ctx, sx, y, SELO, SELO, 36);
        ctx.fill();
        ctx.fillStyle = fg; ctx.textAlign = 'center';
        ctx.font = `700 58px ${F_TITULO}`;
        ctx.fillText(fmtNota(media), sx + SELO / 2, y + 78);
        ctx.font = `700 20px ${F_TEXTO}`;
        ctx.fillText('média', sx + SELO / 2, y + 110);
        ctx.textAlign = 'left';
        largNome = LARG - SELO - 28;
    }
    // nome e "tipo · bairro"
    let ty = y;
    ctx.fillStyle = '#292524';
    ctx.font = `700 64px ${F_TITULO}`;
    quebrarLinhas(ctx, en.restaurante || 'Restaurante', largNome, 2).forEach(l => { ty += 66; ctx.fillText(l, X, ty); ty += 8; });
    const sub = [en.tipo, en.bairro || en.cidade].map(s => (s || '').trim()).filter(Boolean).join(' · ');
    if (sub) {
        ctx.fillStyle = '#78716c';
        ctx.font = `600 34px ${F_TEXTO}`;
        ty += 44;
        ctx.fillText(ajustarLinha(ctx, sub, largNome), X, ty);
    }
    y = Math.max(ty, media !== null ? y + SELO : y) + 34;
    ctx.fillStyle = '#f3e3e8';
    ctx.fillRect(X, y, LARG, 3);
    y += 30;
    // até 3 pratos, melhores primeiro
    const nota = (p) => { const n = parseNota(notaVista(p)); return isNaN(n) ? -1 : n; };
    const pratos = pratosDe(en).filter(p => (p.nome || '').trim()).slice().sort((a, b) => nota(b) - nota(a)).slice(0, 3);
    pratos.forEach(p => {
        const n = notaVista(p);
        let largPrato = LARG;
        if (n) {
            ctx.font = `700 34px ${F_TEXTO}`;
            const pw = ctx.measureText(n).width + 40;
            const [bg, fg] = TONS_IMG[notaTone(n)];
            ctx.fillStyle = bg;
            caminhoRedondo(ctx, X + LARG - pw, y + 4, pw, 52, 26);
            ctx.fill();
            ctx.fillStyle = fg; ctx.textAlign = 'center';
            ctx.fillText(n, X + LARG - pw / 2, y + 42);
            ctx.textAlign = 'left';
            largPrato = LARG - pw - 24;
        }
        ctx.fillStyle = '#292524';
        ctx.font = `600 38px ${F_TEXTO}`;
        ctx.fillText(ajustarLinha(ctx, p.nome.trim(), largPrato), X, y + 43);
        y += 66;
    });
    // observação, se couber antes do rodapé
    const rodapeY = CY + CH - PAD;
    if ((en.obs || '').trim()) {
        ctx.fillStyle = '#57534e';
        ctx.font = `italic 500 34px ${F_TEXTO}`;
        const cabem = Math.min(2, Math.floor((rodapeY - 50 - (y + 12)) / 46));
        if (cabem > 0) {
            y += 12;
            quebrarLinhas(ctx, `“${en.obs.trim()}”`, LARG, cabem).forEach(l => { y += 40; ctx.fillText(l, X, y); y += 6; });
        }
    }
    // rodapé
    ctx.fillStyle = '#e11d48';
    ctx.font = `700 30px ${F_TEXTO}`;
    ctx.fillText('Recomendado por Matheus & Naju 💕', X, rodapeY);
    ctx.fillStyle = '#292524';
    ctx.font = `700 30px ${F_TITULO}`;
    ctx.textAlign = 'right';
    ctx.fillText('MajuChef', X + LARG, rodapeY);
    return new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
};
export const gerarImagem = async (en) => {
    await fontesProntas();
    const foto = await carregarFoto((en.fotos || [])[0]);
    try {
        return await desenharRecomendacao(en, foto);
    } catch (err) {
        // foto sem permissão de uso no canvas: sai com o fundo nas cores do app
        return foto ? desenharRecomendacao(en, null) : null;
    }
};
export const nomeArquivo = (en) => `majuchef-${fold(en.restaurante).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'recomendacao'}.jpg`;

// ----- janela de escolha -----
export const shareModal = document.getElementById('share-modal');
export const btnShareImagem = document.getElementById('btn-share-imagem');
export let shareAlvo = null;
export const rotuloImagem = (t) => { btnShareImagem.querySelector('span').textContent = t; };
export const abrirCompartilhar = (en) => {
    // a imagem começa a ser feita já, para o compartilhar ser chamado logo no toque
    // (o iPhone recusa se demorar depois do toque)
    const alvo = { en, blob: null };
    alvo.pronta = gerarImagem(en).then(b => (alvo.blob = b)).catch(() => null);
    shareAlvo = alvo;
    document.getElementById('share-sub').textContent = en.restaurante || '';
    rotuloImagem('Como imagem');
    btnShareImagem.disabled = false;
    shareModal.classList.remove('hidden');
    shareModal.classList.add('flex');
};
window.closeShareModal = () => {
    shareModal.classList.add('hidden');
    shareModal.classList.remove('flex');
    shareAlvo = null;
};
// Monta um texto pronto de recomendação e usa o compartilhamento
// nativo do celular (se disponível) ou copia pra área de transferência.
export const compartilharTexto = async (en) => {
    if (!en) return;
    const pratos = Array.isArray(en.pratos) ? en.pratos : [];
    const linhas = pratos.filter(p => p.nome).map(p => `- ${p.nome}${notaVista(p) ? ' (nota ' + notaVista(p) + ')' : ''}`);

    let texto = `🍽️ ${en.restaurante || 'Restaurante'}`;
    if (en.tipo) texto += ` · ${en.tipo}`;
    if (en.preco) texto += ` · ${en.preco}`;
    if (textoLocal(en)) texto += ` · ${textoLocal(en)}`;   // o valor gasto nunca vai no texto
    texto += '\n';
    if (linhas.length) texto += '\n' + linhas.join('\n') + '\n';
    if (en.obs) texto += `\n"${en.obs}"\n`;
    if (en.endereco) texto += `\n📍 ${getMapsUrl(en.endereco)}\n`;
    texto += '\nRecomendado pelo MajuChef 💕';

    if (navigator.share) {
        try {
            await navigator.share({ title: en.restaurante || 'MajuChef', text: texto });
        } catch (err) {
            // Usuário cancelou o compartilhamento; nada a fazer.
        }
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(texto);
            toast('Texto copiado! Agora é só colar.');
        } catch (err) {
            tell('Recomendação', texto);
        }
    } else {
        tell('Recomendação', texto);
    }
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    document.getElementById('btn-share-texto').addEventListener('click', () => {
        const alvo = shareAlvo;
        window.closeShareModal();
        if (alvo) compartilharTexto(alvo.en);
    });
    btnShareImagem.addEventListener('click', async () => {
        const alvo = shareAlvo;
        if (!alvo) return;
        btnShareImagem.disabled = true;
        rotuloImagem('Preparando a imagem…');
        const blob = alvo.blob || await alvo.pronta;
        if (shareAlvo !== alvo) return;   // fechou enquanto preparava
        if (!blob) {
            btnShareImagem.disabled = false;
            rotuloImagem('Como imagem');
            tell('Não deu para fazer a imagem', 'Tente de novo ou mande como texto.');
            return;
        }
        const nome = nomeArquivo(alvo.en);
        const file = new File([blob], nome, { type: 'image/jpeg' });
        if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({ files: [file], title: alvo.en.restaurante || 'MajuChef' });
            } catch (err) {
                if (err && err.name === 'NotAllowedError') {
                    // demorou demais depois do toque: a imagem já está pronta, um toque resolve
                    btnShareImagem.disabled = false;
                    rotuloImagem('Compartilhar imagem');
                    return;
                }
                // cancelou: nada a fazer
            }
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = nome;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast('Imagem salva');
        }
        if (shareAlvo === alvo) window.closeShareModal();
    });
}
