// Aba Quero visitar: lista de desejos.
import { copiaDoc, mostrarDesfazer } from './desfazer.js';
import { tell } from './dialogo.js';
import { wishlistEmptyState, wishlistListEl, wishlistPermissionError } from './elementos.js';
import { estado } from './estado.js';
import { collection, db, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from './firebase.js';
import { skeletonCards } from './lista.js';
import { commitWrite } from './offline.js';
import { TIPO_ICONS, autorDe, escapeHtml, fold, linkInfo, normalizarLink, toast } from './util.js';

// ===================== LISTA DE DESEJOS (restaurantes que queremos visitar) =====================
// Fica numa coleção própria no Firestore ("desejos"), separada dos
// registros de visita ("avaliacoes"). IMPORTANTE: as regras do
// Firestore precisam liberar essa coleção também (mesma lista de
// e-mails autorizados), senão só vai dar erro de permissão aqui.
export const wishlistModal = document.getElementById('wishlist-modal');
export const btnDeleteWish = document.getElementById('btn-delete-wish');

export const loadWishlist = () => {
    wishlistPermissionError.classList.add('hidden');
    estado.wishlistLoaded = false;
    estado.unsubscribeWishlistSnapshot = onSnapshot(collection(db, "desejos"), { includeMetadataChanges: true }, (snapshot) => {
        if (snapshot.metadata.fromCache && snapshot.empty && navigator.onLine) return;
        if (estado.wishlistLoaded && snapshot.docChanges().length === 0) return;
        estado.wishlist = [];
        snapshot.forEach((d) => estado.wishlist.push({ id: d.id, ...d.data() }));
        estado.wishlistLoaded = true;
        if (estado.currentTab === 'desejos') renderWishlist();
    }, (error) => {
        console.error("Erro ao carregar lista de desejos:", error);
        estado.wishlistLoaded = true;
        if (estado.currentTab === 'desejos') wishlistListEl.innerHTML = '';
        if (error.code === 'permission-denied' && estado.currentTab === 'desejos') {
            wishlistPermissionError.classList.remove('hidden');
            wishlistListEl.innerHTML = '';
            wishlistEmptyState.classList.add('hidden');
        }
    });
};

export const renderWishlist = () => {
    wishlistPermissionError.classList.add('hidden');
    const filtered = estado.wishlist.filter(w => {
        if (!estado.searchTerm) return true;
        return fold(w.nome).includes(estado.searchTerm) || fold(w.motivo).includes(estado.searchTerm) || fold(w.tipo).includes(estado.searchTerm);
    }).slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    if (!estado.wishlistLoaded) {
        wishlistListEl.innerHTML = skeletonCards(2);
        wishlistEmptyState.classList.add('hidden');
        return;
    }

    wishlistListEl.innerHTML = '';
    wishlistEmptyState.classList.toggle('hidden', estado.wishlist.length > 0);

    if (estado.wishlist.length > 0 && filtered.length === 0) {
        wishlistListEl.innerHTML = '<div class="no-results">Nenhum item encontrado com essa busca.</div>';
        return;
    }

    filtered.forEach(w => {
        const card = document.createElement('article');
        card.className = 'card wishlist-card';
        card.dataset.id = w.id;
        const link = w.link ? linkInfo(w.link) : null;
        card.innerHTML = `
            <div class="card-main">
                <div class="thumb amber"><i class="fas ${w.tipo ? (TIPO_ICONS[w.tipo] || 'fa-utensils') : 'fa-bookmark'}"></i></div>
                <div class="card-info">
                    <h3 class="card-title">${escapeHtml(w.nome) || 'Sem nome'}</h3>
                    ${w.tipo ? `<p class="wish-tipo">${escapeHtml(w.tipo)}</p>` : ''}
                    ${w.motivo ? `<p class="card-meta wrap">${escapeHtml(w.motivo)}</p>` : ''}
                    ${autorDe(w.criadoPorEmail) ? `<p class="wish-autor">ideia ${autorDe(w.criadoPorEmail) === 'Naju' ? 'da' : 'do'} ${autorDe(w.criadoPorEmail)}</p>` : ''}
                </div>
                ${link ? `<a class="icon-btn wish-link" href="${escapeHtml(w.link)}" target="_blank" rel="noopener noreferrer" aria-label="${link.label}"><i class="${link.icon}"></i></a>` : ''}
            </div>`;
        card.innerHTML += `
            <button type="button" class="btn btn-soft btn-sm btn-block wish-visit-btn" data-id="${escapeHtml(w.id)}"><i class="fas fa-utensils"></i>Já fomos!</button>
        `;
        wishlistListEl.appendChild(card);
    });
};

// Abre o formulário de nova visita já com o nome preenchido. O item só
// sai da lista de desejos quando a visita for salva de verdade — se
// fecharem o formulário sem salvar, o desejo continua lá.
export const goVisitWishlistItem = (id) => {
    const w = estado.wishlist.find(x => x.id === id);
    if (!w) return;
    window.openAddModal({ restaurante: w.nome || '', wishId: id });
};

export const resetWishlistFields = () => {
    document.getElementById('w-nome').value = '';
    document.getElementById('w-motivo').value = '';
    document.getElementById('w-tipo').value = '';
    document.getElementById('w-link').value = '';
};

window.openWishlistAddModal = () => {
    estado.isEditingWish = false;
    estado.draftWishId = doc(collection(db, "desejos")).id;
    resetWishlistFields();
    document.getElementById('wishlist-modal-title').innerText = 'Quero visitar';
    btnDeleteWish.classList.add('hidden');
    wishlistModal.classList.remove('hidden');
    wishlistModal.classList.add('flex');
};

window.openWishlistEditModal = (id) => {
    const w = estado.wishlist.find(x => x.id === id);
    if (!w) return;
    estado.isEditingWish = true;
    estado.draftWishId = id;
    document.getElementById('w-nome').value = w.nome || '';
    document.getElementById('w-motivo').value = w.motivo || '';
    document.getElementById('w-tipo').value = w.tipo || '';
    document.getElementById('w-link').value = w.link || '';
    document.getElementById('wishlist-modal-title').innerText = 'Editar item';
    btnDeleteWish.classList.remove('hidden');
    wishlistModal.classList.remove('hidden');
    wishlistModal.classList.add('flex');
};

window.closeWishlistModal = () => {
    wishlistModal.classList.add('hidden');
    wishlistModal.classList.remove('flex');
    estado.draftWishId = null;
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    wishlistListEl.addEventListener('click', (e) => {
        if (e.target.closest('.wish-link')) return;   // o link abre sozinho, sem abrir a edição
        const visitBtn = e.target.closest('.wish-visit-btn');
        if (visitBtn) {
            e.stopPropagation();
            goVisitWishlistItem(visitBtn.dataset.id);
            return;
        }
        const card = e.target.closest('.wishlist-card');
        if (card && card.dataset.id) {
            window.openWishlistEditModal(card.dataset.id);
        }
    });
    document.getElementById('btn-save-wish').addEventListener('click', async () => {
        const nome = document.getElementById('w-nome').value.trim();
        if (!nome) { tell('Falta o nome', 'Escrevam o nome do lugar que querem conhecer.'); return; }
        const link = normalizarLink(document.getElementById('w-link').value);
        if (link === null) { tell('Link não reconhecido', 'Colem o link do Instagram, do Google Maps ou do site (ou o @ do perfil).'); return; }
        document.getElementById('w-link').value = link;
        const data = {
            nome,
            motivo: document.getElementById('w-motivo').value.trim(),
            tipo: document.getElementById('w-tipo').value || '',
            link
        };
        try {
            if (estado.isEditingWish) {
                await commitWrite(updateDoc(doc(db, "desejos", estado.draftWishId), { ...data, editadoPorEmail: estado.currentUser.email }));
            } else {
                await commitWrite(setDoc(doc(db, "desejos", estado.draftWishId), { ...data, criadoPorEmail: estado.currentUser.email, createdAt: new Date().toISOString() }));
            }
            window.closeWishlistModal();
            toast('Salvo na lista');
        } catch (err) {
            console.error('Erro ao salvar item da lista de desejos:', err);
            tell('Não deu para salvar', 'Confira a internet e tente de novo.');
        }
    });
    btnDeleteWish.addEventListener('click', async () => {
        const id = estado.draftWishId;
        if (!id) return;
        const w = estado.wishlist.find(x => x.id === id);
        try {
            await commitWrite(deleteDoc(doc(db, "desejos", id)));
            if (estado.draftWishId === id) window.closeWishlistModal();
            if (w) mostrarDesfazer('Saiu da lista', 'desejos', id, copiaDoc(w), 'Voltou para a lista');
        } catch (err) {
            console.error('Erro ao excluir item da lista de desejos:', err);
            tell('Não deu para excluir', 'Confira a internet e tente de novo.');
        }
    });
}
