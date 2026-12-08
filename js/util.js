// Utilidades: tipos de comida, nomes, escapeHtml, links, datas, toast e quem é quem.
// Tipos de comida disponíveis para cadastro e filtro
export const TIPOS_COMIDA = [
    'Brasileira', 'Italiana', 'Japonesa', 'Árabe', 'Hambúrguer', 'Pizza',
    'Poke', 'Chinesa', 'Mexicana', 'Churrascaria', 'Vegetariana/Vegana',
    'Francesa', 'Padaria/Cafeteria', 'Doceria/Sorveteria', 'Outro'
];

// Ícone de cada tipo de comida (usado quando o registro não tem foto)
export const TIPO_ICONS = {
    'Brasileira': 'fa-utensils', 'Italiana': 'fa-bowl-food', 'Japonesa': 'fa-fish', 'Árabe': 'fa-utensils',
    'Hambúrguer': 'fa-burger', 'Pizza': 'fa-pizza-slice', 'Poke': 'fa-fish', 'Chinesa': 'fa-bowl-rice',
    'Mexicana': 'fa-pepper-hot', 'Churrascaria': 'fa-drumstick-bite', 'Vegetariana/Vegana': 'fa-leaf',
    'Francesa': 'fa-wine-glass', 'Padaria/Cafeteria': 'fa-mug-hot', 'Doceria/Sorveteria': 'fa-ice-cream', 'Outro': 'fa-utensils'
};

// Normaliza o nome do restaurante para agrupar visitas do mesmo lugar
// mesmo com pequenas diferenças de maiúsculas/espaços.
export const normalizeName = (s) => (s || '').trim().toLowerCase();
// minúsculas e sem acento, pra "taqueria" achar "Taquería"
export const fold = (s) => normalizeName(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// SEGURANÇA: escapa qualquer valor antes de inseri-lo via innerHTML,
// para que texto digitado (nome do restaurante, prato, observações etc.)
// nunca seja interpretado como HTML/JS.
export const escapeHtml = (value) => {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

// Link do "Quero visitar": aceita @perfil (Instagram), um texto colado com o link
// dentro, ou um endereço sem https. Devolve '' se vazio e null se não parecer link.
export const normalizarLink = (txt) => {
    const t = (txt || '').trim();
    if (!t) return '';
    const url = t.match(/https?:\/\/[^\s<>"']+/i);
    if (url) return url[0].replace(/[).,!?]+$/, '');
    const perfil = t.match(/^@([\w.]{1,30})$/);
    if (perfil) return `https://www.instagram.com/${perfil[1]}`;
    if (/^(www\.)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(t)) return 'https://' + t;
    return null;
};
export const isMapsLink = (url) => /(google\.[a-z.]+\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(url || '');
export const linkInfo = (url) => /instagram\.com/i.test(url) ? { icon: 'fa-brands fa-instagram', label: 'Abrir no Instagram' }
    : isMapsLink(url) ? { icon: 'fas fa-location-dot', label: 'Ver no mapa' }
    : { icon: 'fas fa-globe', label: 'Abrir o site' };

// Monta uma URL do Google Maps a partir do que a pessoa colou: se já for
// um link, usa direto; se for um endereço em texto, monta uma busca.
export const getMapsUrl = (endereco) => {
    if (!endereco) return '';
    const trimmed = endereco.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
};

// ===================== DATAS =====================
// Data de hoje no fuso do aparelho. (toISOString usa UTC e, no Brasil,
// depois das 21h já devolveria o dia seguinte.)
export const todayLocal = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const formatDateBR = (isoDate) => {
    const parts = String(isoDate || '').split('-');
    if (parts.length !== 3) return isoDate || '';
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
};
export const formatDateShort = (isoDate) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
    if (!m) return isoDate || '';
    const mes = MESES[parseInt(m[2], 10) - 1];
    return mes ? `${parseInt(m[3], 10)} ${mes} ${m[1]}` : formatDateBR(isoDate);
};

export const toastEl = document.getElementById('toast');

// Aviso rápido no rodapé (substitui os alert() de sucesso)
export let toastTimer = null;
export const toast = (msg) => {
    toastEl.textContent = msg;
    // com a barra de desfazer aberta, o aviso sobe para não ficar por cima dela
    toastEl.classList.toggle('acima', !document.getElementById('undo-bar').classList.contains('hidden'));
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
};

// ===================== SAUDAÇÃO PERSONALIZADA =====================
// Só existem duas contas (a do Matheus e a da Naju, criadas manualmente
// no Firebase Console). O e-mail dele fica listado aqui; qualquer
// outro e-mail autorizado é tratado como sendo o dela.
export const EMAIL_MATHEUS = 'matheusdfagundes2612@gmail.com';
export const getFirstName = (email) => ((email || '').toLowerCase() === EMAIL_MATHEUS ? 'Matheus' : 'Naju');
// Autor gravado no registro; vazio se o registro é antigo e não tem (nunca chutar "Naju")
export const autorDe = (email) => (email ? getFirstName(email) : '');
