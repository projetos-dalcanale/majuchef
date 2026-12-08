// Notas: cores, formato, nota de cada um (segredo via notaVista) e faixas de nota.
import { estado } from './estado.js';
import { escapeHtml, getFirstName } from './util.js';

// ===================== NOTAS =====================
export const parseNota = (s) => parseFloat(String(s ?? '').trim().replace(',', '.'));
// Cor de acordo com a nota: < 5 vermelho, 5 a 7 laranja, 8 a 10 verde
export const toneOf = (num) => {
    if (num === null || num === undefined || isNaN(num)) return 'tone-none';
    if (num < 5) return 'tone-bad';
    if (num < 8) return 'tone-mid';
    return 'tone-good';
};
export const notaTone = (notaStr) => toneOf(parseNota(notaStr));
export const fmtNota = (n) => Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');

// ----- nota de cada um -----
// Cada prato pode ter notaMatheus e notaNaju; "nota" continua sendo a do casal (média das dadas).
// Prato antigo (só "nota") é "nota dos dois" e nunca fica pendente.
export const NOTA_CAMPO = { Matheus: 'notaMatheus', Naju: 'notaNaju' };
export const euNome = () => getFirstName(estado.currentUser?.email);
export const outroNome = () => euNome() === 'Matheus' ? 'Naju' : 'Matheus';
export const campoEu = () => NOTA_CAMPO[euNome()];
export const campoOutro = () => NOTA_CAMPO[outroNome()];
export const daNaju = (nome) => nome === 'Naju' ? 'da Naju' : 'do Matheus';
export const temNotaSeparada = (p) => !!(p && (p.notaMatheus || p.notaNaju));
// o outro já deu a nota e eu ainda não: a nota dele fica escondida (o segredo)
export const faltaMinhaNota = (p) => !!(p && p[campoOutro()] && !p[campoEu()]);
export const notaVista = (p) => faltaMinhaNota(p) ? '' : String(p?.nota ?? '');
export const notaDoCasal = (m, n) => {
    const ns = [m, n].map(parseNota).filter(x => !isNaN(x));
    return ns.length ? fmtNota(ns.reduce((a, b) => a + b, 0) / ns.length) : '';
};
export const pratosDe = (en) => Array.isArray(en?.pratos) ? en.pratos : [];
export const pendentesDe = (en) => pratosDe(en).filter(faltaMinhaNota);
// chip de prato (card e tela do restaurante): nota escondida vira cadeado
export const dishChip = (p) => faltaMinhaNota(p)
    ? `<span class="dish tone-none">${escapeHtml(p.nome) || 'Prato'} <i class="fas fa-lock" aria-label="nota escondida até você dar a sua"></i></span>`
    : `<span class="dish ${notaTone(p.nota)}">${escapeHtml(p.nome) || 'Prato'}${p.nota ? ` <b>${escapeHtml(p.nota)}</b>` : ''}</span>`;

// Nota média de um registro (visita), a partir das notas numéricas dos pratos dela
export const getEntryAvgNota = (en) => {
    const pratos = Array.isArray(en.pratos) ? en.pratos : [];
    const nums = pratos.map(p => parseNota(notaVista(p))).filter(n => !isNaN(n));
    return nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : null;
};

// Faixa (ruim/médio/bom) de uma nota média, nas mesmas faixas usadas nas cores
export const getNotaBucket = (avg) => {
    if (avg === null || avg === undefined) return null;
    if (avg < 5) return 'ruim';
    if (avg < 8) return 'medio';
    return 'bom';
};

export const NOTA_BUCKETS = [
    { key: 'ruim', label: 'Ruins', tone: 'tone-bad' },
    { key: 'medio', label: 'Médios', tone: 'tone-mid' },
    { key: 'bom', label: 'Bons', tone: 'tone-good' }
];
