// Resumo: números, gráfico por mês e listas.
import { btnStats } from './elementos.js';
import { estado } from './estado.js';
import { GROUP_SORTERS, bestDishes, groupVisits } from './lista.js';
import { fmtNota, notaVista, parseNota, toneOf } from './notas.js';
import { MESES, escapeHtml, formatDateShort, normalizeName, todayLocal } from './util.js';
import { fmtValor } from './valor-local.js';

// ===================== RESUMO / ESTATÍSTICAS =====================
export const statsModal = document.getElementById('stats-modal');
export const statsBodyEl = document.getElementById('stats-body');

export const statTile = (label, value, cls = '', small = false) => `
    <div class="stat ${cls}">
        <span class="stat-label">${label}</span>
        <span class="stat-value ${small ? 'sm' : ''}">${value}</span>
    </div>
`;

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
// dias desde uma data 'AAAA-MM-DD' até hoje
export const diasDesde = (data) => {
    const [a, m, d] = (data || '').split('-').map(Number);
    const [ha, hm, hd] = todayLocal().split('-').map(Number);
    if (!a || !m || !d) return null;
    return Math.round((Date.UTC(ha, hm - 1, hd) - Date.UTC(a, m - 1, d)) / 86400000);
};
export const haQuanto = (dias) => dias < 14 ? `há ${plural(dias, 'dia', 'dias')}`
    : dias < 60 ? `há ${plural(Math.floor(dias / 7), 'semana', 'semanas')}`
    : dias < 365 ? `há ${plural(Math.floor(dias / 30.44), 'mês', 'meses')}`
    : `há ${plural(Math.floor(dias / 365), 'ano', 'anos')}`;

export const rankItem = (pos, nome, titulo, sub, pill) => `
    <button type="button" class="rank-item" data-nome="${escapeHtml(nome)}">
        <span class="rank-pos">${pos}</span>
        <span class="rank-main"><span class="rank-title">${escapeHtml(titulo)}</span><span class="rank-sub">${escapeHtml(sub)}</span></span>
        ${pill || ''}
    </button>`;
export const secaoResumo = (titulo, lista, html) => `<section class="stats-section"><h3>${titulo}</h3><div class="rank" data-list="${lista}">${html}</div></section>`;

// Visitas por mês nos últimos 12 meses (até o mês atual)
export let mesesResumo = [];
export const legendaMeses = () => {
    const totalAno = mesesResumo.reduce((t, m) => t + m.n, 0);
    return `<b>${plural(totalAno, 'visita', 'visitas')}</b> nos últimos 12 meses`;
};
export const graficoMeses = () => {
    const [ha, hm] = todayLocal().split('-').map(Number);
    mesesResumo = Array.from({ length: 12 }, (_, i) => {
        const dt = new Date(ha, hm - 12 + i, 1);
        const chave = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        return { chave, nome: `${MESES[dt.getMonth()]} ${dt.getFullYear()}`, curto: MESES[dt.getMonth()], n: estado.entries.filter(en => (en.data || '').startsWith(chave)).length };
    });
    const max = Math.max(1, ...mesesResumo.map(m => m.n));
    return `
        <section class="stats-section">
            <h3>Visitas por mês</h3>
            <div class="months" role="group" aria-label="Visitas por mês nos últimos 12 meses">${mesesResumo.map(m => `
                <button type="button" class="month-bar${m.n ? '' : ' zero'}" data-mes="${m.chave}" data-n="${m.n}" aria-label="${m.nome}: ${plural(m.n, 'visita', 'visitas')}">
                    <span class="month-fill" style="height:${m.n ? Math.max(6, Math.round(m.n / max * 92)) : 2}px"></span>
                    <span class="month-label" aria-hidden="true">${m.curto}</span>
                </button>`).join('')}
            </div>
            <p id="month-caption" class="month-caption" aria-live="polite">${legendaMeses()}</p>
        </section>`;
};

window.openStatsModal = () => {
    if (!estado.entries.length) {
        statsBodyEl.innerHTML = `<div class="no-results">Ainda não há visitas registradas. Quando vocês registrarem a primeira, o resumo aparece aqui.${estado.wishlist.length ? `<br>Na lista Quero visitar: ${plural(estado.wishlist.length, 'lugar', 'lugares')}.` : ''}</div>`;
        statsModal.classList.remove('hidden');
        statsModal.classList.add('flex');
        return;
    }
    const lugares = groupVisits(estado.entries).sort(GROUP_SORTERS.recentes);
    const ano = todayLocal().slice(0, 4);
    const allNotas = estado.entries.flatMap(en => Array.isArray(en.pratos) ? en.pratos : []).map(p => parseNota(notaVista(p))).filter(n => !isNaN(n));
    const notaMedia = allNotas.length ? allNotas.reduce((t, n) => t + n, 0) / allNotas.length : null;

    const tipoCounts = {};
    estado.entries.forEach(en => { if (en.tipo) tipoCounts[en.tipo] = (tipoCounts[en.tipo] || 0) + 1; });
    const [tipoTop, tipoTopCount] = Object.entries(tipoCounts).sort((a, b) => b[1] - a[1])[0] || ['—', 0];
    const melhor = lugares.filter(g => g.avg !== null).sort((a, b) => b.avg - a.avg)[0];
    const comValor = estado.entries.filter(en => (en.data || '').startsWith(ano) && typeof en.valor === 'number' && en.valor > 0);
    const gastoAno = Math.round(comValor.reduce((t, en) => t + en.valor, 0) * 100) / 100;

    const tiles = `<div class="stats">${[
        statTile('Restaurantes', lugares.filter(g => normalizeName(g.nome)).length),
        statTile('Visitas', estado.entries.length),
        statTile('Nota média', notaMedia !== null ? fmtNota(notaMedia) : '—', notaMedia !== null ? toneOf(notaMedia) : ''),
        statTile(`Visitas em ${ano}`, estado.entries.filter(en => (en.data || '').startsWith(ano)).length),
        statTile('Tipo mais visitado', tipoTopCount ? `${escapeHtml(tipoTop)} · ${tipoTopCount}x` : '—', 'stat-wide', true),
        statTile('Melhor restaurante', melhor ? `${escapeHtml(melhor.nome)} · ${fmtNota(melhor.avg)}` : '—', 'stat-wide tone-good', true),
        comValor.length ? statTile(`Gasto em ${ano}`, `${fmtValor(gastoAno)} · ${plural(comValor.length, 'visita', 'visitas')}`, 'stat-wide', true) : ''
    ].join('')}</div>`;

    // lugares com mais de uma visita
    const mais = lugares.filter(g => normalizeName(g.nome) && g.visits.length > 1)
        .sort((a, b) => b.visits.length - a.visits.length).slice(0, 5);
    const maisHtml = mais.length ? secaoResumo('Mais visitados', 'mais', mais.map((g, i) => rankItem(i + 1, g.nome, g.nome,
        `${plural(g.visits.length, 'visita', 'visitas')}${g.last.data ? ' · última ' + formatDateShort(g.last.data) : ''}`,
        g.avg !== null ? `<span class="pill ${toneOf(g.avg)}">${fmtNota(g.avg)}</span>` : '')).join('')) : '';

    // melhores pratos (cada prato conta uma vez por lugar, com a nota mais recente)
    const pratos = lugares.filter(g => normalizeName(g.nome)).flatMap(g => bestDishes(g.visits)
        .filter(p => p.nome && !isNaN(parseNota(notaVista(p)))).map(p => ({ ...p, lugar: g.nome, num: parseNota(notaVista(p)) })))
        .sort((a, b) => b.num - a.num).slice(0, 5);
    const pratosHtml = pratos.length ? secaoResumo('Melhores pratos', 'pratos', pratos.map((p, i) => rankItem(i + 1, p.lugar, p.nome, p.lugar,
        `<span class="pill ${toneOf(p.num)}">${escapeHtml(p.nota)}</span>`)).join('')) : '';

    // lugares bons (média 8+) sem visita há 2 meses ou mais
    const saudade = lugares.map(g => ({ g, dias: diasDesde(g.last.data) }))
        .filter(x => normalizeName(x.g.nome) && x.g.avg !== null && x.g.avg >= 8 && x.dias !== null && x.dias >= 60)
        .sort((a, b) => b.dias - a.dias).slice(0, 3);
    const saudadeHtml = saudade.length ? secaoResumo('Faz tempo que não voltamos', 'saudade', saudade.map((x, i) => rankItem(i + 1, x.g.nome, x.g.nome,
        `${haQuanto(x.dias)}${x.g.tipo ? ' · ' + x.g.tipo : ''}`,
        `<span class="pill ${toneOf(x.g.avg)}">${fmtNota(x.g.avg)}</span>`)).join('')) : '';

    const desejos = estado.wishlist.length ? `<div class="stats" style="margin-top:24px">${statTile('Na lista Quero visitar', estado.wishlist.length, 'stat-wide amber')}</div>` : '';

    statsBodyEl.innerHTML = tiles + graficoMeses() + saudadeHtml + maisHtml + pratosHtml + desejos;
    statsBodyEl.scrollTop = 0;
    statsModal.classList.remove('hidden');
    statsModal.classList.add('flex');
};

window.closeStatsModal = () => {
    statsModal.classList.add('hidden');
    statsModal.classList.remove('flex');
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    statsBodyEl.addEventListener('click', (e) => {
        const bar = e.target.closest('.month-bar');
        if (bar) {
            const meses = bar.parentElement;
            const jaSel = bar.classList.contains('sel');
            meses.querySelectorAll('.month-bar').forEach(b => b.classList.remove('sel'));
            meses.classList.toggle('has-sel', !jaSel);
            const m = mesesResumo.find(x => x.chave === bar.dataset.mes);
            if (!jaSel) bar.classList.add('sel');
            document.getElementById('month-caption').innerHTML = jaSel || !m ? legendaMeses()
                : `<b>${m.nome}</b> · ${m.n ? plural(m.n, 'visita', 'visitas') : 'nenhuma visita'}`;
            return;
        }
        const item = e.target.closest('.rank-item');
        if (item && item.dataset.nome) window.openProfileModal(item.dataset.nome);
    });
    btnStats.addEventListener('click', () => window.openStatsModal());
}
