// Filtros da lista: tipo de comida e faixa de nota.
import { filterChipsEl, notaFilterChipsEl } from './elementos.js';
import { estado } from './estado.js';
import { groupVisits, renderCards } from './lista.js';
import { NOTA_BUCKETS, getNotaBucket } from './notas.js';
import { TIPOS_COMIDA, escapeHtml } from './util.js';

// Popula o <select> de tipo de comida do modal a partir da lista única TIPOS_COMIDA
export const tipoSelect = document.getElementById('f-tipo');
// Chips de filtro por tipo de comida (só mostra os tipos que existem nos registros).
// Tocar de novo no chip ativo desfaz o filtro.
export const renderFilterChips = () => {
    const presentTipos = TIPOS_COMIDA.filter(t => estado.entries.some(en => en.tipo === t));
    if (estado.filterTipo && !presentTipos.includes(estado.filterTipo)) estado.filterTipo = '';
    if (presentTipos.length === 0) {
        filterChipsEl.innerHTML = '';
        filterChipsEl.classList.add('hidden');
        filterChipsEl.classList.remove('flex');
        return;
    }
    filterChipsEl.classList.remove('hidden');
    filterChipsEl.classList.add('flex');
    filterChipsEl.innerHTML = presentTipos.map(t =>
        `<button type="button" data-tipo="${escapeHtml(t)}" class="chip ${estado.filterTipo === t ? 'is-active' : ''}">${escapeHtml(t)}</button>`
    ).join('');
};

// Chips de filtro por faixa de nota (só mostra as faixas que existem nos registros)
export const renderNotaFilterChips = () => {
    const presentBuckets = new Set(groupVisits(estado.entries).map(g => getNotaBucket(g.avg)).filter(Boolean));
    if (estado.filterNota && !presentBuckets.has(estado.filterNota)) estado.filterNota = '';
    if (presentBuckets.size === 0) {
        notaFilterChipsEl.innerHTML = '';
        notaFilterChipsEl.classList.add('hidden');
        notaFilterChipsEl.classList.remove('flex');
        return;
    }
    notaFilterChipsEl.classList.remove('hidden');
    notaFilterChipsEl.classList.add('flex');
    notaFilterChipsEl.innerHTML = NOTA_BUCKETS.filter(b => presentBuckets.has(b.key)).map(b =>
        `<button type="button" data-nota="${b.key}" class="chip ${b.tone} ${estado.filterNota === b.key ? 'is-active' : ''}">${b.label}</button>`
    ).join('');
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    TIPOS_COMIDA.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        tipoSelect.appendChild(opt);
        document.getElementById('w-tipo').appendChild(opt.cloneNode(true));
    });
    filterChipsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-tipo]');
        if (!btn) return;
        estado.filterTipo = estado.filterTipo === btn.dataset.tipo ? '' : btn.dataset.tipo;
        renderCards();
    });
    notaFilterChipsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-nota]');
        if (!btn) return;
        estado.filterNota = estado.filterNota === btn.dataset.nota ? '' : btn.dataset.nota;
        renderCards();
    });
}
