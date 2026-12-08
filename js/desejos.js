// Aba Quero visitar: lista de desejos.
import { copiaDoc, mostrarDesfazer } from './desfazer.js';
import { tell } from './dialogo.js';
import { wishlistEmptyState, wishlistListEl, wishlistPermissionError } from './elementos.js';
import { estado } from './estado.js';
import { IMG_COVER, IMG_THUMB, cld, imgHtml, reduzirFoto, uploadPhotoToCloudinary } from './fotos.js';
import { collection, db, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from './firebase.js';
import { skeletonCards } from './lista.js';
import { euNome, outroNome } from './notas.js';
import { coordsDeEndereco, lerPonto } from './geo.js';
import { criarPonto } from './mapa-ponto.js';
import { commitWrite, contarFila, descartarDaFila, enviarFila, fotoNaFila, fotosEsperando, guardarNaFila } from './offline.js';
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
        window.atualizarMapa?.();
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

// ----- "Quero muito": cada um marca o seu (queroMatheus / queroNaju) -----
export const querMuito = (w) => !!(w.queroMatheus || w.queroNaju);
const quantosQuerem = (w) => (w.queroMatheus ? 1 : 0) + (w.queroNaju ? 1 : 0);
const textoQuero = (w) => {
    if (quantosQuerem(w) === 2) return 'Os dois querem muito';
    if (w['quero' + euNome()]) return 'Você quer muito';
    return w['quero' + outroNome()] ? `${outroNome()} quer muito` : '';
};
const alternarQuero = async (id) => {
    const w = estado.wishlist.find(x => x.id === id);
    if (!w) return;
    const campo = 'quero' + euNome();
    try {
        await commitWrite(updateDoc(doc(db, "desejos", id), { [campo]: !w[campo] }));
    } catch (err) {
        console.error('Erro ao marcar "Quero muito":', err);
        toast('Não foi possível marcar');
    }
};

export const renderWishlist = () => {
    wishlistPermissionError.classList.add('hidden');
    const filtered = estado.wishlist.filter(w => {
        if (!estado.searchTerm) return true;
        return fold(w.nome).includes(estado.searchTerm) || fold(w.motivo).includes(estado.searchTerm) || fold(w.tipo).includes(estado.searchTerm);
    }).slice().sort((a, b) => quantosQuerem(b) - quantosQuerem(a) || (b.createdAt || '').localeCompare(a.createdAt || ''));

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
        const foto = Array.isArray(w.fotos) ? w.fotos[0] : '';
        const quero = textoQuero(w);
        const marcado = !!w['quero' + euNome()];
        card.innerHTML = `
            ${foto ? `<div class="cover">${imgHtml(foto, IMG_COVER)}</div>` : ''}
            <div class="card-main">
                ${foto ? '' : `<div class="thumb amber"><i class="fas ${w.tipo ? (TIPO_ICONS[w.tipo] || 'fa-utensils') : 'fa-bookmark'}"></i></div>`}
                <div class="card-info">
                    <h3 class="card-title">${escapeHtml(w.nome) || 'Sem nome'}</h3>
                    ${w.tipo ? `<p class="wish-tipo">${escapeHtml(w.tipo)}</p>` : ''}
                    ${w.motivo ? `<p class="card-meta wrap">${escapeHtml(w.motivo)}</p>` : ''}
                    ${autorDe(w.criadoPorEmail) ? `<p class="wish-autor">ideia ${autorDe(w.criadoPorEmail) === 'Naju' ? 'da' : 'do'} ${autorDe(w.criadoPorEmail)}</p>` : ''}
                    ${quero ? `<p class="wish-quero"><i class="fas fa-fire"></i>${quero}</p>` : ''}
                    ${fotosEsperando.get(w.id) ? '<p class="wish-espera"><i class="fas fa-clock"></i>Foto esperando internet</p>' : ''}
                </div>
                ${link ? `<a class="icon-btn wish-link" href="${escapeHtml(w.link)}" target="_blank" rel="noopener noreferrer" aria-label="${link.label}"><i class="${link.icon}"></i></a>` : ''}
            </div>`;
        card.innerHTML += `
            <div class="wish-actions">
                <button type="button" class="btn btn-sm wish-quero-btn" data-id="${escapeHtml(w.id)}" aria-pressed="${marcado}"><i class="fas fa-fire"></i>Quero muito</button>
                <button type="button" class="btn btn-soft btn-sm wish-visit-btn" data-id="${escapeHtml(w.id)}"><i class="fas fa-utensils"></i>Já fomos!</button>
            </div>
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

let fotoNova = null;      // arquivo escolhido e ainda não salvo
let fotoMexida = false;   // sem mexer, salvar não toca no campo "fotos"
let fotoTemp = '';        // endereço temporário da foto mostrada
const mostrarFoto = (foto) => {
    if (fotoTemp) { URL.revokeObjectURL(fotoTemp); fotoTemp = ''; }
    const src = foto instanceof Blob ? (fotoTemp = URL.createObjectURL(foto)) : cld(foto, IMG_THUMB);
    document.getElementById('w-foto-preview').innerHTML = foto
        ? `<div class="photo-tile"><img src="${escapeHtml(src)}" alt="Foto do lugar"><button type="button" class="foto-remove-btn" aria-label="Remover foto"><i class="fas fa-xmark"></i></button></div>`
        : '';
};
const comecarFoto = (url) => {
    fotoNova = null;
    fotoMexida = false;
    document.getElementById('w-foto-input').value = '';
    mostrarFoto(url);
};

let pontoWish = { atualizar() {} };   // "Achar no mapa" do desejo (criado no iniciar)
const mostrarPontoWish = (w) => {
    const p = !w ? null : 'lat' in w ? { lat: w.lat, lng: w.lng } : (coordsDeEndereco(w.endereco) || coordsDeEndereco(w.link));
    document.getElementById('w-lat').value = p && p.lat != null ? p.lat : '';
    document.getElementById('w-lng').value = p && p.lng != null ? p.lng : '';
    pontoWish.atualizar();
};

export const resetWishlistFields = () => {
    document.getElementById('w-nome').value = '';
    document.getElementById('w-motivo').value = '';
    document.getElementById('w-tipo').value = '';
    document.getElementById('w-link').value = '';
    document.getElementById('w-endereco').value = '';
    mostrarPontoWish(null);
    comecarFoto('');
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
    document.getElementById('w-endereco').value = w.endereco || '';
    mostrarPontoWish(w);
    comecarFoto(Array.isArray(w.fotos) ? w.fotos[0] || '' : '');
    if (fotosEsperando.get(id)) {
        fotoNaFila(id).then(blob => { if (blob && estado.draftWishId === id && !fotoMexida) mostrarFoto(blob); })
            .catch(err => console.warn('Foto na fila indisponível:', err));
    }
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
    pontoWish = criarPonto({ endereco: 'w-endereco', lat: 'w-lat', lng: 'w-lng', area: document.getElementById('w-ponto'), reserva: 'w-link' });
    wishlistListEl.addEventListener('click', (e) => {
        if (e.target.closest('.wish-link')) return;   // o link abre sozinho, sem abrir a edição
        const queroBtn = e.target.closest('.wish-quero-btn');
        if (queroBtn) {
            alternarQuero(queroBtn.dataset.id);
            return;
        }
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
    document.getElementById('w-foto-input').addEventListener('change', (e) => {
        const arquivo = e.target.files[0];
        if (!arquivo) return;
        fotoNova = arquivo;
        fotoMexida = true;
        mostrarFoto(arquivo);
        e.target.value = '';
    });
    document.getElementById('w-foto-preview').addEventListener('click', (e) => {
        if (!e.target.closest('.foto-remove-btn')) return;
        fotoNova = null;
        fotoMexida = true;
        mostrarFoto('');
    });
    const btnSalvar = document.getElementById('btn-save-wish');
    btnSalvar.addEventListener('click', async () => {
        const nome = document.getElementById('w-nome').value.trim();
        if (!nome) { tell('Falta o nome', 'Escrevam o nome do lugar que querem conhecer.'); return; }
        const link = normalizarLink(document.getElementById('w-link').value);
        if (link === null) { tell('Link não reconhecido', 'Colem o link do Instagram, do Google Maps ou do site (ou o @ do perfil).'); return; }
        document.getElementById('w-link').value = link;
        const data = {
            nome,
            motivo: document.getElementById('w-motivo').value.trim(),
            tipo: document.getElementById('w-tipo').value || '',
            link,
            endereco: document.getElementById('w-endereco').value.trim()
        };
        const ponto = lerPonto('w-lat', 'w-lng');
        data.lat = ponto ? ponto.lat : null;
        data.lng = ponto ? ponto.lng : null;
        // guarda tudo antes de esperar o envio: a tela pode ser fechada e outra aberta no meio
        const id = estado.draftWishId, editando = estado.isEditingWish;
        const arquivo = fotoNova, mexida = fotoMexida;
        btnSalvar.disabled = true;
        try {
            let esperar = null, fotoPerdida = false;
            if (mexida) {
                data.fotos = [];
                if (arquivo) {
                    btnSalvar.textContent = 'Enviando foto...';
                    const blob = await reduzirFoto(arquivo);
                    if (!navigator.onLine) esperar = blob;
                    else {
                        try { data.fotos = [await uploadPhotoToCloudinary(blob)]; }
                        catch (err) { console.warn('Foto vai esperar a internet:', err); esperar = blob; }
                    }
                }
                try { await descartarDaFila(id); }
                catch (err) { console.warn('Fila de fotos indisponível:', err); }
            }
            if (editando) {
                await commitWrite(updateDoc(doc(db, "desejos", id), { ...data, editadoPorEmail: estado.currentUser.email }));
            } else {
                await commitWrite(setDoc(doc(db, "desejos", id), { ...data, criadoPorEmail: estado.currentUser.email, createdAt: new Date().toISOString() }));
            }
            if (esperar) {
                try { await guardarNaFila(id, [esperar], 'desejos'); }
                catch (err) { console.error('Não deu para guardar a foto:', err); fotoPerdida = true; }
            }
            if (mexida) {
                await contarFila();
                if (estado.currentTab === 'desejos') renderWishlist();
            }
            if (estado.draftWishId === id) window.closeWishlistModal();
            if (fotoPerdida) tell('Foto não guardada', 'O lugar foi salvo, mas a foto não pôde ser guardada no aparelho. Adicionem de novo quando tiver internet.');
            else toast(esperar ? 'Salvo · a foto sobe quando a internet voltar' : 'Salvo na lista');
            if (esperar) setTimeout(enviarFila, 30000);   // sinal oscilando: tenta de novo daqui a pouco
        } catch (err) {
            console.error('Erro ao salvar item da lista de desejos:', err);
            tell('Não deu para salvar', 'Confira a internet e tente de novo.');
        } finally {
            btnSalvar.disabled = false;
            btnSalvar.textContent = 'Salvar';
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
