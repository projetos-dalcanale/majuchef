// Álbum de fotos por data ou por lugar.
import { estado } from './estado.js';
import { imgHtml } from './fotos.js';
import { GROUP_SORTERS, SORTERS, groupVisits } from './lista.js';
import { plural } from './resumo.js';
import { escapeHtml, formatDateShort } from './util.js';

// ===================== ÁLBUM DE FOTOS =====================
// Todas as fotos já enviadas, por mês da visita ou por restaurante. Só leitura.
export const IMG_ALBUM = 'c_fill,g_auto,w_240,h_240,q_auto,f_auto';
export const MESES_LONGOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const albumModal = document.getElementById('album-modal');
export const albumBodyEl = document.getElementById('album-body');
export let albumModo = 'data';
export let albumGrupos = [];   // [{ titulo, fotos: [{ url, legenda: { texto, nome } }] }]
// legenda com o nome do lugar (grafia da visita mais recente, igual à lista)
export const fotosDaVisita = (v, nome) => (Array.isArray(v.fotos) ? v.fotos : []).filter(u => typeof u === 'string' && u)
    .map(url => ({ url, legenda: { texto: [nome || 'Restaurante', v.data ? formatDateShort(v.data) : ''].filter(Boolean).join(' · '), nome } }));
export const montarAlbum = () => {
    const lugares = groupVisits(estado.entries);
    if (albumModo === 'lugar') {
        return lugares.sort(GROUP_SORTERS.recentes)
            .map(g => ({ titulo: g.nome || 'Sem nome', fotos: g.visits.flatMap(v => fotosDaVisita(v, g.nome || '')) }))
            .filter(g => g.fotos.length);
    }
    const nomeDe = new Map(lugares.flatMap(g => g.visits.map(v => [v.id, g.nome || ''])));
    const porMes = new Map();
    [...estado.entries].sort(SORTERS.recentes).forEach(v => {
        const fotos = fotosDaVisita(v, nomeDe.get(v.id));
        if (!fotos.length) return;
        const chave = /^\d{4}-\d{2}/.test(v.data || '') ? v.data.slice(0, 7) : '';
        if (!porMes.has(chave)) porMes.set(chave, []);
        porMes.get(chave).push(...fotos);
    });
    return [...porMes].sort((a, b) => (a[0] === '' ? 1 : b[0] === '' ? -1 : b[0].localeCompare(a[0])))
        .map(([chave, fotos]) => ({ titulo: chave ? `${MESES_LONGOS[+chave.slice(5, 7) - 1]} de ${chave.slice(0, 4)}` : 'Sem data', fotos }));
};
export const renderAlbum = () => {
    albumModal.querySelectorAll('[data-album]').forEach(b => {
        const on = b.dataset.album === albumModo;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on);
    });
    albumGrupos = montarAlbum();
    albumBodyEl.innerHTML = albumGrupos.length ? albumGrupos.map((g, gi) => `
        <section class="album-grupo">
            <h3 class="album-grupo-titulo">${escapeHtml(g.titulo)} · ${plural(g.fotos.length, 'foto', 'fotos')}</h3>
            <div class="album-grade">${g.fotos.map((f, fi) => `<button type="button" class="album-foto" data-g="${gi}" data-f="${fi}" aria-label="${escapeHtml(f.legenda.texto)}">${imgHtml(f.url, IMG_ALBUM)}</button>`).join('')}</div>
        </section>`).join('')
        : '<div class="album-vazio"><i class="fas fa-images"></i>As fotos das visitas aparecem aqui.</div>';
    albumBodyEl.scrollTop = 0;
};
window.openAlbumModal = () => {
    renderAlbum();
    albumModal.classList.remove('hidden');
    albumModal.classList.add('flex');
};
window.closeAlbumModal = () => {
    albumModal.classList.add('hidden');
    albumModal.classList.remove('flex');
};
// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    albumModal.addEventListener('click', (e) => {
        const modo = e.target.closest('[data-album]');
        if (modo) { albumModo = modo.dataset.album; renderAlbum(); return; }
        const foto = e.target.closest('.album-foto');
        if (!foto) return;
        const g = albumGrupos[+foto.dataset.g];
        if (g) window.openPhotoViewer(g.fotos.map(f => f.url), +foto.dataset.f, g.fotos.map(f => f.legenda));
    });
    document.getElementById('btn-album').addEventListener('click', () => window.openAlbumModal());
}
