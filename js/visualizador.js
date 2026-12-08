// Foto em tela cheia com swipe e legenda.
import { IMG_FULL, cld } from './fotos.js';

// ===================== VISUALIZADOR DE FOTOS (lightbox) =====================
export let photoViewerList = [];
export let photoViewerIndex = 0;
export const photoViewerModal = document.getElementById('photo-viewer-modal');
export const photoViewerImg = document.getElementById('photo-viewer-img');
export const photoViewerPrevBtn = document.getElementById('photo-viewer-prev');
export const photoViewerNextBtn = document.getElementById('photo-viewer-next');
export const photoViewerCountEl = document.getElementById('photo-viewer-count');
export const photoViewerLegendaEl = document.getElementById('photo-viewer-legenda');
export const btnVerRestaurante = document.getElementById('btn-ver-restaurante');
export let photoViewerLegendas = null;
export const renderPhotoViewer = () => {
    const orig = photoViewerList[photoViewerIndex];
    // versão grande porém otimizada; se falhar, cai para a original
    photoViewerImg.onerror = () => { if (photoViewerImg.getAttribute('src') !== orig) photoViewerImg.src = orig; };
    photoViewerImg.src = cld(orig, IMG_FULL);
    // já deixa a próxima foto carregando
    if (photoViewerList.length > 1) new Image().src = cld(photoViewerList[(photoViewerIndex + 1) % photoViewerList.length], IMG_FULL);
    const temVarias = photoViewerList.length > 1;
    photoViewerPrevBtn.classList.toggle('hidden', !temVarias);
    photoViewerNextBtn.classList.toggle('hidden', !temVarias);
    photoViewerCountEl.textContent = temVarias ? `${photoViewerIndex + 1} / ${photoViewerList.length}` : '';
    // legenda e "Ver restaurante" só quando aberto pelo álbum
    const leg = photoViewerLegendas && photoViewerLegendas[photoViewerIndex];
    photoViewerLegendaEl.textContent = leg ? leg.texto : '';
    photoViewerLegendaEl.classList.toggle('hidden', !leg);
    btnVerRestaurante.classList.toggle('hidden', !(leg && leg.nome));
};

// legendas: opcional, [{ texto, nome }] na mesma ordem das fotos
window.openPhotoViewer = (urls, startIndex = 0, legendas = null) => {
    photoViewerList = urls;
    photoViewerLegendas = legendas;
    photoViewerIndex = startIndex;
    renderPhotoViewer();
    photoViewerModal.classList.remove('hidden');
    photoViewerModal.classList.add('flex');
};

window.closePhotoViewer = () => {
    photoViewerModal.classList.add('hidden');
    photoViewerModal.classList.remove('flex');
};

window.photoViewerNav = (delta) => {
    photoViewerIndex = (photoViewerIndex + delta + photoViewerList.length) % photoViewerList.length;
    renderPhotoViewer();
};

// Deslizar o dedo para o lado troca de foto
export let swipeStartX = null;
// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    btnVerRestaurante.addEventListener('click', () => {
        const leg = photoViewerLegendas && photoViewerLegendas[photoViewerIndex];
        if (!leg || !leg.nome) return;
        window.closePhotoViewer();
        window.openProfileModal(leg.nome);
    });
    photoViewerModal.addEventListener('touchstart', (e) => { swipeStartX = e.touches[0].clientX; }, { passive: true });
    photoViewerModal.addEventListener('touchend', (e) => {
        if (swipeStartX === null || photoViewerList.length < 2) { swipeStartX = null; return; }
        const dx = e.changedTouches[0].clientX - swipeStartX;
        swipeStartX = null;
        if (Math.abs(dx) > 50) window.photoViewerNav(dx < 0 ? 1 : -1);
    });
}
