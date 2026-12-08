// Tela do restaurante: histórico de visitas.
import { shareEntry } from './compartilhar.js';
import { estado } from './estado.js';
import { IMG_COVER, IMG_THUMB, imgHtml } from './fotos.js';
import { SORTERS, toggleFavorito } from './lista.js';
import { dishChip, faltaMinhaNota, fmtNota, notaVista, parseNota, pendentesDe, pratosDe, toneOf } from './notas.js';
import { fotosEsperando } from './offline.js';
import { autorDe, escapeHtml, formatDateShort, getMapsUrl, normalizeName } from './util.js';
import { fmtValor, textoLocal } from './valor-local.js';

// ===================== PERFIL DO RESTAURANTE (histórico de visitas) =====================
// Junta todos os registros que têm o mesmo nome de restaurante (ignorando
// maiúsculas/espaços) pra montar um histórico com tudo que já foi provado lá.
export const getRestaurantEntries = (name) => {
    const norm = normalizeName(name);
    return estado.entries.filter(en => normalizeName(en.restaurante) === norm);
};

export const profileModal = document.getElementById('profile-modal');
export const profileTitleEl = document.getElementById('profile-title');
export const profileSubtitleEl = document.getElementById('profile-subtitle');
export const profileBodyEl = document.getElementById('profile-body');

export const getVisits = (name) => getRestaurantEntries(name).sort(SORTERS.recentes);
export let profilePhotos = [];   // todas as fotos do restaurante (para a foto grande)

// Desenha a tela do restaurante. Devolve false se não sobrou nenhuma visita.
export const renderProfile = () => {
    const visits = getVisits(estado.profileRestaurantName);
    if (!visits.length) return false;
    estado.profileVisits = visits;
    estado.profileRestaurantName = visits[0].restaurante;
    const latest = (campo) => (visits.find(v => v[campo]) || {})[campo] || '';
    estado.profileRestaurantTipo = latest('tipo');
    const preco = latest('preco');
    const endereco = latest('endereco');

    profileTitleEl.innerText = estado.profileRestaurantName;

    // Média de todas as notas numéricas dadas aos pratos, somando todas as visitas
    const notas = visits.flatMap(v => Array.isArray(v.pratos) ? v.pratos : []).map(p => parseNota(notaVista(p))).filter(n => !isNaN(n));
    const avg = notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : null;
    profileSubtitleEl.innerHTML = `
        ${estado.profileRestaurantTipo ? `<span class="pill amber">${escapeHtml(estado.profileRestaurantTipo)}</span>` : ''}
        ${preco ? `<span>${escapeHtml(preco)}</span>` : ''}
        <span>${visits.length} visita${visits.length > 1 ? 's' : ''}</span>
        ${avg !== null ? `<span class="pill ${toneOf(avg)}">média ${fmtNota(avg)}</span>` : ''}
    `;

    profilePhotos = visits.flatMap(v => Array.isArray(v.fotos) ? v.fotos : []);
    const local = escapeHtml(textoLocal(visits.find(v => textoLocal(v))));
    const mapa = endereco
        ? `<a class="btn btn-soft btn-sm btn-block detail-map" href="${escapeHtml(getMapsUrl(endereco))}" target="_blank" rel="noopener"><i class="fas fa-location-dot"></i>${local ? `${local} · ` : ''}Ver no mapa</a>`
        : local ? `<p class="detail-local"><i class="fas fa-location-dot"></i>${local}</p>` : '';
    const hero = profilePhotos.length ? `<button type="button" class="cover detail-hero" aria-label="Ver fotos">${imgHtml(profilePhotos[0], IMG_COVER)}${profilePhotos.length > 1 ? `<span class="thumb-count"><i class="fas fa-images"></i>${profilePhotos.length}</span>` : ''}</button>` : '';

    profileBodyEl.innerHTML = mapa + hero + visits.map(v => {
        const badges = pratosDe(v).map(dishChip).join('');
        // depois que os dois votaram: quem gostou mais
        const casal = pratosDe(v).filter(p => !faltaMinhaNota(p) && !isNaN(parseNota(p.notaMatheus)) && !isNaN(parseNota(p.notaNaju))).map(p => {
            const m = parseNota(p.notaMatheus), n = parseNota(p.notaNaju);
            const quem = m === n ? 'mesma nota' : `${m > n ? 'Matheus' : 'Naju'} gostou mais`;
            return `<p class="nota-casal"><b>${escapeHtml(p.nome) || 'Prato'}</b> · Matheus ${escapeHtml(p.notaMatheus)} · Naju ${escapeHtml(p.notaNaju)} · <span>${quem}</span></p>`;
        }).join('');
        const pend = pendentesDe(v).length;
        const darNota = pend ? `<button type="button" class="btn btn-soft btn-sm btn-block nota-dar" data-act="nota"><i class="fas fa-lock"></i>Dar minha nota${pend > 1 ? ` (${pend} pratos)` : ''}</button>` : '';
        const tags = Array.isArray(v.tags) ? v.tags : [];
        const fotos = Array.isArray(v.fotos) ? v.fotos : [];
        return `
            <section class="visit-item" data-id="${escapeHtml(v.id)}">
                <div class="visit-head">
                    <h3 class="visit-date">${escapeHtml(v.data ? formatDateShort(v.data) : 'Sem data')}${typeof v.valor === 'number' && v.valor > 0 ? ` · <span class="visit-valor">${fmtValor(v.valor)}</span>` : ''}</h3>
                    <button type="button" class="icon-btn ${v.favorito ? 'on' : ''}" data-act="fav" aria-pressed="${!!v.favorito}" aria-label="Favorito"><i class="${v.favorito ? 'fas' : 'far'} fa-heart"></i></button>
                    <button type="button" class="icon-btn" data-act="share" aria-label="Compartilhar"><i class="fas fa-share-nodes"></i></button>
                    <button type="button" class="link-btn" data-act="edit">Editar</button>
                </div>
                <div class="dishes">${badges || '<span class="dish-more">Sem pratos registrados</span>'}</div>
                ${casal ? `<div class="notas-casal">${casal}</div>` : ''}
                ${darNota}
                ${v.obs ? `<div class="visit-obs">${escapeHtml(v.obs)}</div>` : ''}
                ${fotosEsperando.get(v.id) ? `<div class="visit-pending"><i class="fas fa-cloud-arrow-up"></i>${fotosEsperando.get(v.id)} foto${fotosEsperando.get(v.id) > 1 ? 's' : ''} esperando internet</div>` : ''}
                ${tags.length ? `<div class="tags">${tags.map(t => `<span>#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                ${fotos.length ? `<div class="visit-photos">${fotos.map((url, i) => `<span class="visit-thumb" data-vid="${escapeHtml(v.id)}" data-idx="${i}">${imgHtml(url, IMG_THUMB)}</span>`).join('')}</div>` : ''}
                ${autorDe(v.criadoPorEmail) ? `<p class="visit-autor">Registrado por ${autorDe(v.criadoPorEmail)}</p>` : ''}
            </section>
        `;
    }).join('');
    return true;
};

window.openProfileModal = (restaurantName) => {
    estado.profileRestaurantName = restaurantName;
    if (!renderProfile()) return;
    profileModal.classList.remove('hidden');
    profileModal.classList.add('flex');
    profileBodyEl.scrollTop = 0;
};

// chamado quando os dados mudam com a tela aberta
export const refreshProfile = () => {
    if (!profileModal.classList.contains('hidden') && !renderProfile()) window.closeProfileModal();
};

window.closeProfileModal = () => {
    profileModal.classList.add('hidden');
    profileModal.classList.remove('flex');
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    profileBodyEl.addEventListener('click', (e) => {
        if (e.target.closest('.detail-hero')) { window.openPhotoViewer(profilePhotos, 0); return; }
        const thumb = e.target.closest('.visit-thumb');
        if (thumb) {
            const v = estado.profileVisits.find(x => x.id === thumb.dataset.vid);
            if (v && Array.isArray(v.fotos) && v.fotos.length) window.openPhotoViewer(v.fotos, parseInt(thumb.dataset.idx, 10) || 0);
            return;
        }
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const id = btn.closest('.visit-item').dataset.id;
        if (btn.dataset.act === 'fav') toggleFavorito(id);
        else if (btn.dataset.act === 'share') shareEntry(id);
        else if (btn.dataset.act === 'nota') openNotaModal(id);
        else openEditModal(id);
    });
}
