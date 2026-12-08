// Tela de registro: abrir, fechar, rascunho, salvar e excluir.
import { copiaDoc, mostrarDesfazer } from './desfazer.js';
import { ask, tell } from './dialogo.js';
import { btnOpenAdd } from './elementos.js';
import { estado } from './estado.js';
import { collection, db, deleteDoc, doc, setDoc, updateDoc } from './firebase.js';
import { reduzirFoto, uploadPhotoToCloudinary } from './fotos.js';
import { commitWrite, contarFila, enviarFila, guardarNaFila } from './offline.js';
import { clearModalFotos, lerPrato, pasteDetails, pratosList, renderFotosPreview, renderPratosRows } from './registro-campos.js';
import { onPlaceChange, pontoEntry, preencherLocal } from './registro-lugar.js';
import { coordsDeEndereco, lerPonto } from './geo.js';
import { fold, toast, todayLocal } from './util.js';
import { coordsDoLink, parseValor, valorNoCampo } from './valor-local.js';

// ===================== MODAL: ABRIR / FECHAR =====================
export const modal = document.getElementById('entry-modal');
export const btnDelete = document.getElementById('btn-delete-entry');

export const DRAFT_KEY = 'majuchef-draft';   // rascunho de visita nova, guardado no aparelho
export let draftFotos = [];                  // fotos do rascunho (só ficam enquanto o app está aberto)
export let saving = false;
export let editSnapshot = '';                // como o registro estava ao abrir a edição
export const $f = (id) => document.getElementById(id);
export const restauranteInput = $f('f-restaurante');
export const placeSuggestionsEl = $f('place-suggestions');
export const placeInfoEl = $f('place-info');
export const tipoQuickEl = $f('tipo-quick');
export const dishSuggestionsEl = $f('dish-suggestions');
export const moreDetails = $f('more-details');
export const btnHere = $f('btn-here');
export const draftBanner = $f('draft-banner');
export const nameError = $f('name-error');

// ----- formulário e rascunho -----
export const readForm = () => ({
    restaurante: restauranteInput.value,
    tipo: $f('f-tipo').value,
    data: $f('f-data').value,
    preco: $f('f-preco').value,
    endereco: $f('f-endereco').value,
    lat: $f('f-lat').value,
    lng: $f('f-lng').value,
    valor: $f('f-valor').value,
    bairro: $f('f-bairro').value,
    cidade: $f('f-cidade').value,
    tags: $f('f-tags').value,
    obs: $f('f-obs').value,
    favorito: $f('f-favorito').checked,
    pratos: [...pratosList.querySelectorAll('.prato-row')].map(lerPrato).filter(p => p.nome.trim() || p.nota)
});

export const fillForm = (f) => {
    restauranteInput.value = f.restaurante || '';
    $f('f-tipo').value = f.tipo || '';
    $f('f-data').value = f.data || '';
    $f('f-preco').value = f.preco || '';
    $f('f-endereco').value = f.endereco || '';
    // registro antigo (sem o campo "lat") com link do "Estou aqui": o ponto vem do link
    const p = 'lat' in f ? { lat: f.lat, lng: f.lng } : coordsDeEndereco(f.endereco);
    $f('f-lat').value = p && p.lat != null ? p.lat : '';
    $f('f-lng').value = p && p.lng != null ? p.lng : '';
    pontoEntry.atualizar();
    $f('f-valor').value = valorNoCampo(f.valor);
    $f('f-bairro').value = f.bairro || '';
    $f('f-cidade').value = f.cidade || '';
    $f('f-tags').value = f.tags || '';
    $f('f-obs').value = f.obs || '';
    $f('f-favorito').checked = !!f.favorito;
    renderPratosRows(Array.isArray(f.pratos) ? f.pratos : [], true);
};

export const snapshotForm = () => JSON.stringify([readForm(), estado.modalFotos.map(f => f.url || f.previewUrl)]);

export const loadDraft = () => {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch (e) { return null; }
};
export const clearDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    draftFotos.forEach(f => { if (f.previewUrl) URL.revokeObjectURL(f.previewUrl); });
    draftFotos = [];
};
export const saveDraft = () => {
    if (estado.isEditing || saving || modal.classList.contains('hidden')) return;
    const f = readForm();
    const vazio = !estado.modalFotos.length && !f.pratos.length && !f.favorito
        && ![f.restaurante, f.tipo, f.preco, f.endereco, f.valor, f.bairro, f.cidade, f.tags, f.obs].some(v => v.trim());
    try {
        if (vazio) localStorage.removeItem(DRAFT_KEY);
        else localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...f, autofill: estado.autofill, wishId: estado.pendingWishId, nFotos: estado.modalFotos.length }));
    } catch (e) {}
};
export const resetModalFields = () => {
    $f('paste-text').value = '';
    pasteDetails.open = false;
    moreDetails.open = false;
    estado.autofill = {};
    draftBanner.classList.add('hidden');
    nameError.classList.add('hidden');
    btnHere.disabled = false;
    fillForm({ data: todayLocal() });
    clearModalFotos();
    renderFotosPreview();
};

export const showModal = () => {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modal.querySelector('.sheet-body').scrollTop = 0;
};

// preset (opcional): { restaurante, tipo, wishId } vindo do "Já fomos!", da roleta ou do histórico
window.openAddModal = async (preset) => {
    let draft = loadDraft();
    if (draft && preset && fold(draft.restaurante) !== fold(preset.restaurante)) {
        const descartar = await ask({
            title: 'Há um rascunho', ok: 'Começar outro', cancel: 'Continuar rascunho', danger: true,
            message: `Vocês começaram a registrar ${draft.restaurante || 'uma visita'}. Descartar e começar outro?`
        });
        if (descartar) draft = null;
        else preset = null;
        if (!modal.classList.contains('hidden')) return;   // abriu outra coisa enquanto perguntava
    }
    estado.isEditing = false;
    estado.pendingWishId = null;
    estado.draftId = doc(collection(db, "avaliacoes")).id;
    resetModalFields();

    if (draft) {
        fillForm(draft);
        estado.autofill = draft.autofill || {};
        estado.pendingWishId = (preset && preset.wishId) || draft.wishId || null;
        estado.modalFotos = draftFotos;
        draftFotos = [];
        renderFotosPreview();
        const perdeuFotos = draft.nFotos > estado.modalFotos.length;
        $f('draft-text').textContent = perdeuFotos ? 'Rascunho recuperado · escolha as fotos de novo' : 'Rascunho recuperado';
        draftBanner.classList.remove('hidden');
    } else {
        clearDraft();
        if (preset) {
            restauranteInput.value = preset.restaurante || '';
            $f('f-tipo').value = preset.tipo || '';
            estado.pendingWishId = preset.wishId || null;
        }
    }

    $f('modal-title').innerText = 'Novo registro';
    btnDelete.classList.add('hidden');
    showModal();
    onPlaceChange();
};

window.openEditModal = (id) => {
    const en = estado.entries.find(e => e.id === id);
    if (!en) return;
    estado.isEditing = true;
    estado.pendingWishId = null;
    estado.draftId = id;
    resetModalFields();
    fillForm({ ...en, tags: Array.isArray(en.tags) ? en.tags.join(', ') : '' });
    estado.modalFotos = (Array.isArray(en.fotos) ? en.fotos : []).map(url => ({ url }));
    fotosAoAbrir = estado.modalFotos.map(f => f.url);
    renderFotosPreview();
    moreDetails.open = true;
    $f('modal-title').innerText = 'Editar registro';
    btnDelete.classList.remove('hidden');
    showModal();
    onPlaceChange();
    editSnapshot = snapshotForm();
    // visita antiga com o link do "Estou aqui" e sem bairro: busca agora (só grava se salvarem)
    const c = !en.bairro && !en.cidade ? coordsDoLink(en.endereco) : null;
    // preenchido pelo app, não pela pessoa: se ela ainda não mexeu, fechar sem salvar não pergunta nada
    let semMudanca = false;
    if (c) preencherLocal(c.lat, c.lng, id, false, () => { semMudanca = snapshotForm() === editSnapshot; }).then(achou => {
        if (achou && semMudanca && estado.draftId === id) editSnapshot = snapshotForm();
    });
};

export let fotosAoAbrir = [];   // fotos do registro quando a edição abriu

// fecha sem perguntar (depois de salvar ou excluir)
export const hideModal = () => {
    const guardar = !estado.isEditing && !!loadDraft();
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    estado.draftId = null;
    estado.pendingWishId = null;
    if (guardar) { draftFotos = estado.modalFotos; estado.modalFotos = []; }
    else clearModalFotos();
    renderFotosPreview();
};

// fechar pela pessoa: visita nova vira rascunho; edição com mudanças pede confirmação
window.closeModal = async () => {
    if (saving || modal.classList.contains('hidden')) return;
    if (estado.isEditing) {
        if (snapshotForm() !== editSnapshot) {
            const id = estado.draftId;
            const descartar = await ask({ title: 'Descartar as alterações?', message: 'O que vocês mudaram nesta visita não será salvo.', ok: 'Descartar', cancel: 'Continuar editando', danger: true });
            if (!descartar || saving || estado.draftId !== id || modal.classList.contains('hidden')) return;
        }
    }
    else saveDraft();
    hideModal();
};

// ===================== SALVAR / EXCLUIR =====================
export const btnSaveEntry = document.getElementById('btn-save-entry');

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    modal.addEventListener('input', saveDraft);
    modal.addEventListener('change', saveDraft);
    modal.addEventListener('click', () => setTimeout(saveDraft));
    $f('btn-discard-draft').addEventListener('click', () => {
        clearDraft();
        estado.pendingWishId = null;
        resetModalFields();
        onPlaceChange();
    });
    btnOpenAdd.addEventListener('click', () => {
        if (estado.currentTab === 'desejos') window.openWishlistAddModal();
        else window.openAddModal();
    });
    btnSaveEntry.addEventListener('click', async () => {
        const restaurante = document.getElementById('f-restaurante').value.trim();
        if (!restaurante) {
            nameError.classList.remove('hidden');
            restauranteInput.focus();
            restauranteInput.scrollIntoView({ block: 'center' });
            return;
        }

        const pratos = Array.from(document.querySelectorAll('#pratos-list .prato-row'))
            .map(row => { const p = lerPrato(row); p.nome = p.nome.trim(); p.nota = String(p.nota).trim(); return p; })
            .filter(p => p.nome || p.nota);

        const tags = document.getElementById('f-tags').value.split(',').map(t => t.trim()).filter(Boolean);

        const originalBtnText = btnSaveEntry.innerText;
        btnSaveEntry.disabled = true;
        saveDraft();
        saving = true;   // enquanto salva, a tela não fecha
        // visita nova num lugar da lista "Quero visitar" tira o item de lá
        const desejo = estado.wishlist.find(w => fold(w.nome) === fold(restaurante));
        const wishId = estado.isEditing ? null : (desejo ? desejo.id : estado.pendingWishId);

        try {
            // Fotos que já tinham URL (Cloudinary) não sobem de novo; só as novas, já reduzidas.
            // Sem internet, ou se o envio falhar, elas esperam no aparelho (fila abaixo).
            const fotos = [];
            const esperar = [];
            let semRede = !navigator.onLine;
            for (const f of estado.modalFotos) {
                if (f.url) { fotos.push(f.url); continue; }
                btnSaveEntry.innerText = 'Preparando fotos...';
                const blob = await (f.reduzida || (f.reduzida = reduzirFoto(f.file)));
                if (!semRede) {
                    btnSaveEntry.innerText = 'Enviando fotos...';
                    try { fotos.push(await uploadPhotoToCloudinary(blob)); continue; }
                    catch (err) { console.warn('Foto vai esperar a internet:', err); semRede = true; }
                }
                esperar.push(blob);
            }
            // foto que chegou da fila enquanto a edição estava aberta não pode sumir
            if (estado.isEditing) {
                const atual = (estado.entries.find(x => x.id === estado.draftId) || {}).fotos || [];
                atual.forEach(u => { if (!fotosAoAbrir.includes(u) && !fotos.includes(u)) fotos.push(u); });
            }
            btnSaveEntry.innerText = 'Salvando...';
            const ponto = lerPonto('f-lat', 'f-lng');   // só o que foi conferido na tela (ou veio de um link com coordenadas)

            const data = {
                restaurante,
                tipo: document.getElementById('f-tipo').value || '',
                data: document.getElementById('f-data').value || '',
                preco: document.getElementById('f-preco').value || '',
                endereco: document.getElementById('f-endereco').value.trim(),
                lat: ponto ? ponto.lat : null,
                lng: ponto ? ponto.lng : null,
                valor: parseValor(document.getElementById('f-valor').value),
                bairro: document.getElementById('f-bairro').value.trim(),
                cidade: document.getElementById('f-cidade').value.trim(),
                obs: document.getElementById('f-obs').value.trim(),
                pratos,
                tags,
                fotos,
                favorito: document.getElementById('f-favorito').checked
            };

            // Quem criou fica registrado só na criação; nas edições guardamos quem editou.
            if (estado.isEditing) {
                await commitWrite(updateDoc(doc(db, "avaliacoes", estado.draftId), { ...data, editadoPorEmail: estado.currentUser.email }));
            } else {
                await commitWrite(setDoc(doc(db, "avaliacoes", estado.draftId), { ...data, criadoPorEmail: estado.currentUser.email, createdAt: new Date().toISOString() }));
            }

            const savedId = estado.draftId;
            let fotosGuardadas = true;
            if (esperar.length) {
                try { await guardarNaFila(savedId, esperar); await contarFila(); }
                catch (err) { console.error('Não deu para guardar as fotos:', err); fotosGuardadas = false; }
            }

            // Visita salva: agora sim o desejo de origem (se houver) sai da lista.
            if (!estado.isEditing) clearDraft();
            hideModal();
            if (wishId) {
                try { await commitWrite(deleteDoc(doc(db, "desejos", wishId))); }
                catch (err) { console.error('Erro ao remover da lista de desejos:', err); }
            }
            if (!fotosGuardadas) tell('Fotos não guardadas', 'A visita foi salva, mas as fotos não puderam ser guardadas no aparelho. Adicionem de novo quando tiver internet.');
            else if (esperar.length) toast(`Salvo · ${esperar.length > 1 ? 'as fotos sobem' : 'a foto sobe'} quando a internet voltar`);
            else toast(navigator.onLine ? 'Registro salvo' : 'Salvo no aparelho · envia quando voltar a internet');
            if (esperar.length) setTimeout(enviarFila, 30000);   // sinal oscilando: tenta de novo daqui a pouco
        } catch (err) {
            console.error('Erro ao salvar:', err);
            tell('Não deu para salvar', 'Confira a internet e tente de novo. O que vocês preencheram continua aqui.');
        } finally {
            saving = false;
            btnSaveEntry.disabled = false;
            btnSaveEntry.innerText = originalBtnText;
        }
    });
    btnDelete.addEventListener('click', async () => {
        const id = estado.draftId;
        if (!id) return;
        const en = estado.entries.find(e => e.id === id);
        try {
            await commitWrite(deleteDoc(doc(db, "avaliacoes", id)));
            hideModal();
            if (en) mostrarDesfazer('Visita excluída', 'avaliacoes', id, copiaDoc(en), 'Visita de volta');
        } catch (err) {
            console.error('Erro ao excluir:', err);
            tell('Não deu para excluir', 'Confira a internet e tente de novo.');
        }
    });
}
