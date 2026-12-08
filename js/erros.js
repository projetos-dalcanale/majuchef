// Aviso de erros: grava no Firestore (coleção "erros") o que quebra no celular e mostra a lista para o Matheus.
// Nunca grava dados das visitas: só a mensagem do erro, onde aconteceu, versão, quem e o aparelho.
import { ask } from './dialogo.js';
import { estado } from './estado.js';
import { collection, db, deleteDoc, doc, onSnapshot, setDoc } from './firebase.js';
import { topSheet } from './tela.js';
import { EMAIL_MATHEUS, escapeHtml, getFirstName, toast } from './util.js';
import { VERSAO } from './versao.js';

const MAX_POR_ABERTURA = 20;
const GUARDAR_DIAS = 60;
const VISTO_KEY = 'majuchef-erros-visto';
const RUIDO = /^@firebase\/[\s\S]*(offline|could not reach|unavailable|network)/i;   // Firebase reclamando de falta de internet

export const podeVerErros = (email) => (email || '').toLowerCase() === EMAIL_MATHEUS;

// ----- gravação -----
const jaGravados = new Set();   // mesmo erro só uma vez por abertura do app
let gravadosNaAbertura = 0;
let gravando = false;           // evita que um erro ao gravar gere outro erro ao gravar
const pendentes = [];           // erros antes do login: sobem depois de entrar

const textoDe = (a) => {
    if (a instanceof Error) return a.message || String(a);
    if (typeof a === 'string') return a;
    try { return JSON.stringify(a); } catch { return String(a); }
};
const telaAtual = () => {
    try { const t = topSheet(); return t ? t.id : estado.currentTab; } catch { return estado.currentTab; }
};

const enviar = (dados) => {
    // Sem esperar: sem internet, a fila do próprio Firestore guarda e manda depois. Falha aqui fica quieta.
    try { setDoc(doc(collection(db, 'erros')), { ...dados, email: estado.currentUser.email }).catch(() => {}); } catch { /* nada */ }
};

export const registrarErro = (tipo, mensagem, pilha) => {
    if (gravando) return;
    gravando = true;
    try {
        mensagem = String(mensagem || 'Erro sem mensagem').slice(0, 500);
        pilha = String(pilha || '').slice(0, 1500);
        if (RUIDO.test(mensagem)) return;
        const chave = mensagem + '|' + (pilha.split('\n')[1] || '');
        if (jaGravados.has(chave) || gravadosNaAbertura >= MAX_POR_ABERTURA) return;
        jaGravados.add(chave);
        gravadosNaAbertura++;
        const dados = { quando: new Date().toISOString(), tipo, mensagem, pilha, versao: VERSAO, tela: telaAtual(), aparelho: navigator.userAgent.slice(0, 300) };
        if (estado.currentUser) enviar(dados); else pendentes.push(dados);
    } catch { /* o registro de erro nunca pode quebrar o app */ }
    finally { gravando = false; }
};

// Chamado pelo login: manda o que aconteceu antes de entrar e, para o Matheus, liga a lista.
export const aoEntrar = () => {
    while (pendentes.length) enviar(pendentes.shift());
    if (podeVerErros(estado.currentUser?.email)) ligarLista();
};
export const aoSair = () => {
    if (pararLista) { pararLista(); pararLista = null; }
    erros = [];
    atualizarItemMenu();
};

// ----- lista (só o Matheus) -----
const errosModal = document.getElementById('erros-modal');
const errosBodyEl = document.getElementById('erros-body');
const btnErros = document.getElementById('btn-erros');
const errosNovosEl = document.getElementById('erros-novos');
let erros = [];
let pararLista = null;

const ligarLista = () => {
    if (pararLista) return;
    pararLista = onSnapshot(collection(db, 'erros'), { includeMetadataChanges: true }, (snapshot) => {
        const lista = [];
        snapshot.forEach((d) => lista.push({ id: d.id, ...d.data() }));
        erros = lista.sort((a, b) => String(b.quando || '').localeCompare(String(a.quando || '')));
        atualizarItemMenu();
        if (!errosModal.classList.contains('hidden')) renderErros();
    }, () => { /* sem permissão ou sem internet: só não mostra */ });
};

const visto = () => localStorage.getItem(VISTO_KEY) || '';
const atualizarItemMenu = () => {
    const mostra = podeVerErros(estado.currentUser?.email);
    btnErros.classList.toggle('hidden', !mostra);
    const novos = mostra ? erros.filter((e) => String(e.quando || '') > visto()).length : 0;
    errosNovosEl.textContent = novos > 99 ? '99+' : String(novos);
    errosNovosEl.classList.toggle('hidden', !novos);
};

const quandoCurto = (iso) => {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const dif = Math.round((dia(new Date()) - dia(d)) / 864e5);
    if (dif === 0) return 'hoje ' + hora;
    if (dif === 1) return 'ontem ' + hora;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + hora;
};
// Resumo do aparelho para ler rápido (o texto completo fica nos detalhes)
const aparelhoCurto = (ua = '') => {
    const so = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : 'Outro';
    const nav = /CriOS|Chrome\//.test(ua) && !/Edg\//.test(ua) ? 'Chrome' : /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '';
    return [so, nav].filter(Boolean).join(' · ');
};
// Nome da tela para ler (o código guardado continua o id, ex.: "album-modal")
const TELAS = {
    visitados: 'Visitados', desejos: 'Quero visitar', 'menu-modal': 'Menu', 'entry-modal': 'Registro',
    'profile-modal': 'Restaurante', 'wishlist-modal': 'Desejo', 'stats-modal': 'Resumo', 'album-modal': 'Álbum',
    'erros-modal': 'Erros', 'nota-modal': 'Minha nota', 'share-modal': 'Compartilhar', 'surprise-modal': 'Roleta',
    'photo-viewer-modal': 'Foto', 'app-dialog': 'Janela de aviso',
};
const nomeTela = (t) => TELAS[t] || t || '';
const textoParaCopiar = (e) => [
    `Erro no MajuChef (${e.tipo || 'erro'})`,
    `Quando: ${e.quando}`, `Quem: ${getFirstName(e.email)}`, `Tela: ${nomeTela(e.tela)} (${e.tela})`, `Versão: ${e.versao}`,
    `Aparelho: ${e.aparelho}`, '', e.mensagem, '', e.pilha || '',
].join('\n').trim();

const renderErros = () => {
    errosBodyEl.innerHTML = erros.length ? erros.map((e, i) => `
        <details class="erro-item" data-quando="${escapeHtml(e.quando || '')}">
            <summary>
                <span class="erro-linha">${escapeHtml(quandoCurto(e.quando))} · ${escapeHtml(getFirstName(e.email))} · ${escapeHtml(nomeTela(e.tela))}</span>
                <span class="erro-msg">${escapeHtml(e.mensagem || '')}</span>
            </summary>
            <div class="erro-detalhes">
                <p><b>Versão</b> ${escapeHtml(e.versao || '')} · <b>Aparelho</b> ${escapeHtml(aparelhoCurto(e.aparelho))} · <b>Tipo</b> ${escapeHtml(e.tipo || '')}</p>
                ${e.pilha ? `<pre>${escapeHtml(e.pilha)}</pre>` : ''}
                <button type="button" class="btn btn-ghost" data-copiar="${i}"><i class="fas fa-copy"></i>Copiar</button>
            </div>
        </details>`).join('')
        : '<div class="erros-vazio"><i class="fas fa-circle-check"></i>Nenhum erro por aqui.</div>';
    document.getElementById('btn-erros-apagar').classList.toggle('hidden', !erros.length);
};

const limparAntigos = () => {
    const limite = new Date(Date.now() - GUARDAR_DIAS * 864e5).toISOString();
    erros.filter((e) => String(e.quando || '') < limite)
        .forEach((e) => deleteDoc(doc(db, 'erros', e.id)).catch(() => {}));
    erros = erros.filter((e) => String(e.quando || '') >= limite);
};

window.openErrosModal = () => {
    limparAntigos();
    renderErros();
    if (erros.length) localStorage.setItem(VISTO_KEY, erros[0].quando || '');
    atualizarItemMenu();
    errosModal.classList.remove('hidden');
    errosModal.classList.add('flex');
    errosBodyEl.scrollTop = 0;
};
window.closeErrosModal = () => {
    errosModal.classList.add('hidden');
    errosModal.classList.remove('flex');
};

// Liga a captura de erros (chamado primeiro pelo main.js) e os botões da tela.
export function iniciar() {
    window.addEventListener('error', (ev) => {
        const err = ev.error;
        registrarErro('erro', err?.message || ev.message, err?.stack || `${ev.filename || ''}:${ev.lineno || ''}:${ev.colno || ''}`);
    });
    window.addEventListener('unhandledrejection', (ev) => {
        const r = ev.reason;
        registrarErro('promessa', r instanceof Error ? r.message : textoDe(r), r?.stack || '');
    });
    const original = console.error.bind(console);
    console.error = (...args) => {
        original(...args);
        const comPilha = args.find((a) => a instanceof Error);
        registrarErro('console', args.map(textoDe).join(' '), comPilha?.stack || new Error().stack);
    };

    btnErros.addEventListener('click', () => window.openErrosModal());
    errosBodyEl.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-copiar]');
        if (!b) return;
        const e = erros[+b.dataset.copiar];
        if (!e) return;
        try { await navigator.clipboard.writeText(textoParaCopiar(e)); toast('Copiado'); }
        catch { toast('Não deu para copiar'); }
    });
    document.getElementById('btn-erros-apagar').addEventListener('click', async () => {
        if (!erros.length) return;
        const sim = await ask({ title: 'Apagar todos os erros?', message: 'A lista fica vazia. Erros novos continuam sendo guardados.', ok: 'Apagar', cancel: 'Cancelar', danger: true });
        if (!sim) return;
        const ids = erros.map((e) => e.id);
        erros = [];
        renderErros();
        atualizarItemMenu();
        ids.forEach((id) => deleteDoc(doc(db, 'erros', id)).catch(() => {}));
    });
}
