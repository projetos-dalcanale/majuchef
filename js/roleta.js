// "Não sei onde comer": roleta com a lista de desejos.
import { goVisitWishlistItem, querMuito } from './desejos.js';
import { tell } from './dialogo.js';
import { estado } from './estado.js';
import { TIPOS_COMIDA, escapeHtml } from './util.js';

// ===================== "NÃO SEI ONDE COMER" (roleta com a lista de desejos) =====================
export const surpriseModal = document.getElementById('surprise-modal');
export const wheelCanvas = document.getElementById('wheel-canvas');
export const wheelSpinBtn = document.getElementById('btn-wheel-spin');
export const wheelHint = document.getElementById('wheel-hint');
export const surpriseResult = document.getElementById('surprise-result');
export const surpriseVisitBtn = document.getElementById('btn-surprise-visit');
export const surpriseAgainBtn = document.getElementById('btn-surprise-again');
export const confettiEl = document.getElementById('confetti');

export const WHEEL_COLORS = ['#e11d48', '#d97706', '#be123c', '#ea580c', '#9f1239', '#b45309'];
export const WHEEL_MAX = 10;        // máximo de fatias na roda (com mais que isso, sorteamos entre uma amostra)
export const WHEEL_SPIN_MS = 5200;
export let surpriseCurrentId = null;
export let wheelItems = [];         // itens que estão na roda agora
export let wheelRotation = 0;       // rotação acumulada da roda, em graus
export let wheelSpinning = false;
export let wheelToken = 0;          // invalida giros antigos (ex.: fechou o modal no meio do giro)
export let surpriseTipo = '';       // '' = todos os tipos
export const surpriseTiposEl = document.getElementById('surprise-tipos');
export let soQuero = false;         // só os lugares que alguém marcou "Quero muito"
export const surpriseQueroEl = document.getElementById('surprise-quero');
export const wheelPool = () => estado.wishlist.filter(w => (!soQuero || querMuito(w)) && (!surpriseTipo || w.tipo === surpriseTipo));

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Escolhe os lugares que entram na roda (todos, ou uma amostra aleatória se forem muitos)
export const pickWheelItems = () => {
    const pool = wheelPool();
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, WHEEL_MAX);
};

export const drawWheel = () => {
    const size = 300;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    wheelCanvas.width = size * dpr;
    wheelCanvas.height = size * dpr;
    const ctx = wheelCanvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const n = wheelItems.length;
    const c = size / 2;
    const slice = (Math.PI * 2) / n;
    const fontSize = n <= 5 ? 17 : n <= 8 ? 14 : 12;
    wheelItems.forEach((item, i) => {
        const start = -Math.PI / 2 + i * slice;
        let color = WHEEL_COLORS[i % WHEEL_COLORS.length];
        if (i === n - 1 && n > 1 && n % WHEEL_COLORS.length === 1) color = WHEEL_COLORS[3]; // não repete a cor da 1ª fatia
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.arc(c, c, c, start, start + slice);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.4)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // nome ao longo do raio, cortado com "…" se não couber
        ctx.save();
        ctx.translate(c, c);
        ctx.rotate(start + slice / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.font = `600 ${fontSize}px 'Plus Jakarta Sans', system-ui, sans-serif`;
        const maxWidth = c * 0.54;
        const full = item.nome || 'Sem nome';
        let label = full;
        while (label.length > 1 && ctx.measureText(label).width > maxWidth) label = label.slice(0, -1);
        if (label !== full) label = label.trimEnd() + '…';
        ctx.fillText(label, c - 14, 0);
        ctx.restore();
    });
};

export const resetWheelRotation = () => {
    wheelRotation = 0;
    wheelCanvas.style.transition = 'none';
    wheelCanvas.style.transform = 'rotate(0deg)';
    void wheelCanvas.offsetWidth;
};

export const setSpinning = (on) => {
    wheelSpinning = on;
    wheelSpinBtn.disabled = on;
    surpriseAgainBtn.disabled = on;
    surpriseVisitBtn.disabled = on;
};

export const burstConfetti = () => {
    if (prefersReducedMotion()) return;
    const colors = ['#f43f5e', '#f59e0b', '#fbbf24', '#fb7185', '#34d399', '#ffffff'];
    confettiEl.innerHTML = '';
    for (let i = 0; i < 44; i++) {
        const p = document.createElement('span');
        const angle = Math.random() * Math.PI * 2;
        const dist = 90 + Math.random() * 150;
        p.style.background = colors[i % colors.length];
        p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        p.style.setProperty('--dy', `${Math.sin(angle) * dist - 40}px`);
        p.style.setProperty('--rot', `${(Math.random() * 720 - 360) | 0}deg`);
        p.style.animationDelay = `${Math.random() * 120}ms`;
        confettiEl.appendChild(p);
    }
    setTimeout(() => { confettiEl.innerHTML = ''; }, 1800);
};

export const showSurpriseResult = (item) => {
    surpriseCurrentId = item.id;
    document.getElementById('surprise-nome').innerText = item.nome || 'Sem nome';
    document.getElementById('surprise-motivo').innerText = item.motivo || '';
    surpriseResult.classList.add('hidden');
    void surpriseResult.offsetWidth;
    surpriseResult.classList.remove('hidden');
    surpriseVisitBtn.classList.remove('hidden');
    surpriseAgainBtn.innerHTML = '<i class="fas fa-rotate"></i>Girar de novo';
    wheelHint.textContent = '';
    burstConfetti();
    if (navigator.vibrate) navigator.vibrate([40, 50, 90]);
    surpriseResult.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
};

export const avisarListaVazia = () => tell('A lista está vazia', 'Adicionem na aba Quero visitar um lugar que vocês querem conhecer, e a roleta sorteia entre eles.');

export const spinWheel = () => {
    if (wheelSpinning) return;
    if (!estado.wishlist.length) { avisarListaVazia(); return; }

    // com muitos lugares, cada giro sorteia uma nova amostra de fatias
    if (!wheelItems.length || wheelPool().length > WHEEL_MAX) {
        wheelItems = pickWheelItems();
        resetWheelRotation();
        drawWheel();
    }
    setSpinning(true);
    surpriseResult.classList.add('hidden');
    surpriseVisitBtn.classList.add('hidden');
    wheelHint.textContent = 'Girando…';
    confettiEl.innerHTML = '';

    const n = wheelItems.length;
    const sliceDeg = 360 / n;
    const winner = Math.floor(Math.random() * n);
    // a fatia vencedora precisa parar embaixo do ponteiro (topo); o desvio aleatório evita parar sempre no centro dela
    const jitter = (Math.random() * 0.76 - 0.38) * sliceDeg;
    const target = (((-(winner + 0.5) * sliceDeg + jitter) % 360) + 360) % 360;
    const current = ((wheelRotation % 360) + 360) % 360;
    const delta = (((target - current) % 360) + 360) % 360;
    const reduce = prefersReducedMotion();
    const duration = reduce ? 0 : WHEEL_SPIN_MS;
    wheelRotation += (reduce ? 0 : 5 * 360) + delta;
    wheelCanvas.style.transition = reduce ? 'none' : `transform ${duration}ms cubic-bezier(.12, .72, .12, 1)`;
    wheelCanvas.style.transform = `rotate(${wheelRotation}deg)`;

    const token = ++wheelToken;
    setTimeout(() => {
        if (token !== wheelToken) return;
        setSpinning(false);
        showSurpriseResult(wheelItems[winner]);
    }, duration + 120);
};

// Monta a roda com os lugares dos filtros escolhidos (ou todos)
export const prepararRoleta = () => {
    wheelToken++;
    setSpinning(false);
    const temMarca = estado.wishlist.some(querMuito);
    if (!temMarca) soQuero = false;
    surpriseQueroEl.innerHTML = temMarca
        ? `<button type="button" class="chip ${soQuero ? 'is-active' : ''}" aria-pressed="${soQuero}"><i class="fas fa-fire"></i>Só os que queremos muito</button>` : '';
    surpriseQueroEl.classList.toggle('hidden', !temMarca);
    const base = soQuero ? estado.wishlist.filter(querMuito) : estado.wishlist;
    const tipos = TIPOS_COMIDA.filter(t => base.some(w => w.tipo === t));
    if (surpriseTipo && !tipos.includes(surpriseTipo)) surpriseTipo = '';
    surpriseTiposEl.innerHTML = tipos.length ? ['', ...tipos].map(t =>
        `<button type="button" class="chip ${surpriseTipo === t ? 'is-active' : ''}" data-tipo="${escapeHtml(t)}" aria-pressed="${surpriseTipo === t}">${t ? escapeHtml(t) : 'Todos'}</button>`).join('') : '';
    surpriseTiposEl.classList.toggle('hidden', !tipos.length);
    wheelItems = pickWheelItems();
    resetWheelRotation();
    drawWheel();
    surpriseCurrentId = null;
    surpriseResult.classList.add('hidden');
    surpriseVisitBtn.classList.add('hidden');
    surpriseAgainBtn.innerHTML = '<i class="fas fa-rotate"></i>Girar a roleta';
    confettiEl.innerHTML = '';
    const n = wheelPool().length;
    const lugares = `${n} ${n === 1 ? 'lugar' : 'lugares'}`;
    const quais = (surpriseTipo ? `${lugares} de ${surpriseTipo.toLowerCase()}` : soQuero ? lugares : `${lugares} da lista`)
        + (soQuero ? ' que vocês querem muito' : '');
    wheelHint.textContent = n > WHEEL_MAX
        ? `Toque em girar · sorteando entre ${WHEEL_MAX} de ${quais}`
        : surpriseTipo || soQuero ? `Toque em girar · ${quais}` : 'Toque em girar e deixe a sorte decidir';
};

window.closeSurpriseModal = () => {
    wheelToken++; // cancela um giro em andamento
    setSpinning(false);
    surpriseModal.classList.add('hidden');
    surpriseModal.classList.remove('flex');
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    document.getElementById('btn-surprise').addEventListener('click', () => {
        if (!estado.wishlist.length) {
            avisarListaVazia();
            return;
        }
        surpriseTipo = '';
        soQuero = false;
        prepararRoleta();
        surpriseModal.classList.remove('hidden');
        surpriseModal.classList.add('flex');
    });
    surpriseTiposEl.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-tipo]');
        if (!b || wheelSpinning) return;
        surpriseTipo = b.dataset.tipo;
        prepararRoleta();
    });
    surpriseQueroEl.addEventListener('click', (e) => {
        if (!e.target.closest('button') || wheelSpinning) return;
        soQuero = !soQuero;
        prepararRoleta();
    });
    wheelSpinBtn.addEventListener('click', spinWheel);
    surpriseAgainBtn.addEventListener('click', spinWheel);
    surpriseVisitBtn.addEventListener('click', () => {
        if (!surpriseCurrentId) return;
        const id = surpriseCurrentId;
        window.closeSurpriseModal();
        goVisitWishlistItem(id);
    });
}
