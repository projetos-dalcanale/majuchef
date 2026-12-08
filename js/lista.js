// Aba Visitados: um card por restaurante, ordens, favoritos, abas e avisos da lista.
import { shareLugar } from './compartilhar.js';
import { renderWishlist } from './desejos.js';
import { btnToggleFavoritos, cardsList, emptyState, pageTitle, permissionError, searchInput, sortLabel, sortRow, sortSelect, tabDesejos, tabVisitados, wishlistEmptyState, wishlistListEl, wishlistPermissionError } from './elementos.js';
import { estado, justFavorited, seenCardIds } from './estado.js';
import { renderFilterChips, renderNotaFilterChips } from './filtros.js';
import { collection, db, doc, onSnapshot, updateDoc } from './firebase.js';
import { IMG_COVER, imgHtml } from './fotos.js';
import { dishChip, fmtNota, getEntryAvgNota, getNotaBucket, notaVista, parseNota, pendentesDe, toneOf } from './notas.js';
import { contarFila, enviarFila } from './offline.js';
import { refreshProfile } from './perfil.js';
import { TIPO_ICONS, escapeHtml, fold, formatDateShort, getMapsUrl, normalizeName, toast } from './util.js';

// Esqueleto de card enquanto os dados ainda estão chegando
export const skeletonCards = (n = 3) => Array.from({ length: n }, () => `
    <div class="card skel" aria-hidden="true">
        <div class="card-main">
            <div class="thumb skel-box"></div>
            <div class="card-info"><div class="skel-line w60"></div><div class="skel-line w40"></div></div>
            <div class="skel-box score-sk"></div>
        </div>
    </div>`).join('');

// Ordenação da lista de registros
export const SORTERS = {
    recentes: (a, b) => (b.data || '').localeCompare(a.data || '') || (b.createdAt || '').localeCompare(a.createdAt || ''),
    antigos: (a, b) => (a.data || '').localeCompare(b.data || '') || (a.createdAt || '').localeCompare(b.createdAt || ''),
    'melhor-nota': (a, b) => (getEntryAvgNota(b) ?? -1) - (getEntryAvgNota(a) ?? -1),
    'pior-nota': (a, b) => (getEntryAvgNota(a) ?? 11) - (getEntryAvgNota(b) ?? 11),
    az: (a, b) => (a.restaurante || '').localeCompare(b.restaurante || '', 'pt-BR')
};

// Lista agrupada: um card por restaurante, juntando as visitas do mesmo nome
// (sem diferença de maiúsculas/espaços). Registro sem nome fica sozinho.
export const groupVisits = (lista) => {
    const porLugar = new Map();
    lista.forEach(en => {
        const key = normalizeName(en.restaurante) || 'id:' + en.id;
        if (!porLugar.has(key)) porLugar.set(key, []);
        porLugar.get(key).push(en);
    });
    return [...porLugar].map(([key, visits]) => {
        visits.sort(SORTERS.recentes);
        const latest = (campo) => (visits.find(v => v[campo]) || {})[campo] || '';
        const notas = visits.flatMap(v => Array.isArray(v.pratos) ? v.pratos : []).map(p => parseNota(notaVista(p))).filter(n => !isNaN(n));
        return {
            key, visits, last: visits[0],
            nome: visits[0].restaurante,
            tipo: latest('tipo'), preco: latest('preco'), endereco: latest('endereco'), obs: latest('obs'),
            bairro: latest('bairro'), cidade: latest('cidade'),
            avg: notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null,
            fotos: visits.flatMap(v => Array.isArray(v.fotos) ? v.fotos : []),
            favorito: visits.some(v => v.favorito === true)
        };
    });
};

// Pratos de todas as visitas sem repetir (vale a nota mais recente), do melhor para o pior
export const bestDishes = (visits) => {
    const vistos = new Map();
    visits.forEach(v => (Array.isArray(v.pratos) ? v.pratos : []).forEach((p, i) => {
        const k = fold(p.nome) || `${v.id}:${i}`;
        if (!vistos.has(k)) vistos.set(k, p);
    }));
    const nota = (p) => { const n = parseNota(notaVista(p)); return isNaN(n) ? -1 : n; };
    return [...vistos.values()].sort((a, b) => nota(b) - nota(a));
};

export const GROUP_SORTERS = {
    recentes: (a, b) => SORTERS.recentes(a.last, b.last),
    antigos: (a, b) => SORTERS.antigos(a.last, b.last),   // há mais tempo sem voltar primeiro
    'melhor-nota': (a, b) => (b.avg ?? -1) - (a.avg ?? -1),
    'pior-nota': (a, b) => (a.avg ?? 11) - (b.avg ?? 11),
    az: (a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR')
};

export const syncSortLabel = () => { sortLabel.textContent = sortSelect.options[sortSelect.selectedIndex].text; };
// Filtro "somente favoritos"
export const updateFavoritosToggleUI = () => {
    btnToggleFavoritos.classList.toggle('is-active', estado.filterFavoritos);
};
// ===================== BUSCA SEM RESULTADO =====================
const temFiltro = () => !!(estado.filterTipo || estado.filterNota || estado.filterFavoritos);
// Aviso com um botão que desfaz o que escondeu tudo (a busca, os filtros ou os dois)
export const semResultado = (busca, filtros) => {
    const rotulo = busca && filtros ? 'Limpar busca e filtros' : busca ? 'Limpar busca' : 'Limpar filtros';
    return `<div class="no-results"><p>Nenhum lugar encontrado.</p>
        <button type="button" class="btn btn-soft btn-sm limpar-busca">${rotulo}</button></div>`;
};
const limparBusca = () => {
    searchInput.value = '';
    estado.searchTerm = '';
    if (estado.currentTab === 'visitados') {
        estado.filterTipo = '';
        estado.filterNota = '';
        estado.filterFavoritos = false;
        updateFavoritosToggleUI();
        renderCards();
    } else renderWishlist();
};

// ===================== ABAS: VISITADOS / QUERO VISITAR =====================
export const setActiveTab = (tab) => {
    estado.currentTab = tab;
    const isVisitados = tab === 'visitados';
    tabVisitados.classList.toggle('active', isVisitados);
    tabDesejos.classList.toggle('active', !isVisitados);
    tabVisitados.setAttribute('aria-current', isVisitados ? 'page' : 'false');
    tabDesejos.setAttribute('aria-current', isVisitados ? 'false' : 'page');
    pageTitle.textContent = isVisitados ? 'Visitados' : 'Quero visitar';
    // os desejos não têm pratos nem tags: a busca procura no nome, no tipo e no motivo
    searchInput.placeholder = isVisitados ? 'Buscar restaurante, prato ou tag' : 'Buscar restaurante, tipo ou motivo';

    sortRow.classList.toggle('hidden', !isVisitados);
    cardsList.classList.toggle('hidden', !isVisitados);
    wishlistListEl.classList.toggle('hidden', isVisitados);
    atualizarAvisoNota();
    if (isVisitados) {
        wishlistEmptyState.classList.add('hidden');
        wishlistPermissionError.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        permissionError.classList.add('hidden');
    }

    if (isVisitados) renderCards(); else renderWishlist();

    // transição suave ao trocar de aba
    const list = isVisitados ? cardsList : wishlistListEl;
    list.classList.remove('view-in');
    void list.offsetWidth;
    list.classList.add('view-in');
};

// Marca/desmarca um registro como favorito direto pelo card, sem
// precisar abrir o modal de edição.
export const toggleFavorito = async (id) => {
    const en = estado.entries.find(e => e.id === id);
    if (!en) return;
    if (!en.favorito) justFavorited.add(id);
    try {
        await updateDoc(doc(db, "avaliacoes", id), { favorito: !en.favorito });
    } catch (err) {
        console.error('Erro ao marcar favorito:', err);
        toast('Não foi possível favoritar');
    }
};

// Coração do card do lugar: ligado se alguma visita é favorita.
// Desligar tira de todas; ligar marca a visita mais recente.
export const toggleFavoritoLugar = async (key) => {
    const g = groupVisits(estado.entries).find(x => x.key === key);
    if (!g) return;
    try {
        if (g.favorito) {
            await Promise.all(g.visits.filter(v => v.favorito).map(v => updateDoc(doc(db, "avaliacoes", v.id), { favorito: false })));
        } else {
            justFavorited.add(key);
            await updateDoc(doc(db, "avaliacoes", g.last.id), { favorito: true });
        }
    } catch (err) {
        console.error('Erro ao marcar favorito:', err);
        toast('Não foi possível favoritar');
    }
};

// ===================== CARREGAR / LISTAR =====================
export const loadEntries = () => {
    contarFila().then(enviarFila);
    permissionError.classList.add('hidden');
    estado.entriesLoaded = false;
    renderCards(); // mostra o esqueleto até chegar a primeira resposta
    // includeMetadataChanges: avisa também quando a resposta passa de "cópia do aparelho" para "servidor".
    estado.unsubscribeSnapshot = onSnapshot(collection(db, "avaliacoes"), { includeMetadataChanges: true }, (snapshot) => {
        // Cópia local vazia com internet disponível: espera o servidor responder (evita piscar "nenhum restaurante").
        if (snapshot.metadata.fromCache && snapshot.empty && navigator.onLine) return;
        // Mudança só de metadados (ex.: o servidor confirmou o que já estava na tela): não redesenha.
        if (estado.entriesLoaded && snapshot.docChanges().length === 0) return;
        estado.entries = [];
        snapshot.forEach((d) => estado.entries.push({ id: d.id, ...d.data() }));
        estado.entriesLoaded = true;
        renderCards();
        refreshProfile();
        window.atualizarMapa?.();
    }, (error) => {
        console.error("Erro ao carregar registros:", error);
        estado.entriesLoaded = true;
        cardsList.innerHTML = '';
        emptyState.classList.add('hidden');
        if (error.code === 'permission-denied') permissionError.classList.remove('hidden');
    });
};

// Aviso no topo da lista: pratos em que o outro já deu nota e eu ainda não
export const notaPendenteEl = document.getElementById('nota-pendente');
export const visitasPendentes = () => estado.entries.filter(en => pendentesDe(en).length).sort(SORTERS.recentes);
export const atualizarAvisoPratos = () => {
    const n = estado.entriesLoaded ? estado.entries.reduce((t, en) => t + pendentesDe(en).length, 0) : 0;
    notaPendenteEl.classList.toggle('hidden', !n || estado.currentTab !== 'visitados');
    if (!n) return;
    notaPendenteEl.querySelector('.nota-pendente-txt').textContent =
        `${n} ${n === 1 ? 'prato esperando' : 'pratos esperando'} sua nota`;
};
export const atualizarAvisoNota = () => { atualizarAvisoPratos(); };

export const renderCards = () => {
    renderFilterChips();
    renderNotaFilterChips();
    atualizarAvisoNota();

    const has = (v) => fold(v).includes(estado.searchTerm);
    const visitMatches = (en) => has(en.restaurante) || has(en.tipo) || has(en.obs) || has(en.bairro) || has(en.cidade)
        || (Array.isArray(en.pratos) && en.pratos.some(p => has(p.nome)))
        || (Array.isArray(en.tags) && en.tags.some(t => has(t)));
    // o lugar aparece se alguma visita bate com a busca; nota e favorito valem pelo lugar
    let filtered = groupVisits(estado.entries).filter(g => {
        const matchesSearch = !estado.searchTerm || g.visits.some(visitMatches);
        const matchesTipo = !estado.filterTipo || g.visits.some(v => v.tipo === estado.filterTipo);
        const matchesNota = !estado.filterNota || getNotaBucket(g.avg) === estado.filterNota;
        const matchesFavorito = !estado.filterFavoritos || g.favorito;
        return matchesSearch && matchesTipo && matchesNota && matchesFavorito;
    });
    filtered.sort(GROUP_SORTERS.recentes);
    filtered.sort(GROUP_SORTERS[estado.sortBy] || GROUP_SORTERS.recentes);

    if (!estado.entriesLoaded) {
        cardsList.innerHTML = skeletonCards(3);
        emptyState.classList.add('hidden');
        return;
    }

    cardsList.innerHTML = '';
    emptyState.classList.toggle('hidden', estado.entries.length > 0);

    if (estado.entries.length > 0 && filtered.length === 0) {
        cardsList.innerHTML = semResultado(!!estado.searchTerm, temFiltro());
        return;
    }

    filtered.forEach((g, index) => {
        const pratos = bestDishes(g.visits);
        const dishes = pratos.slice(0, 3).map(dishChip).join('');
        const faltaNota = g.visits.some(v => pendentesDe(v).length);
        const extra = pratos.length > 3 ? `<span class="dish-more">+${pratos.length - 3}</span>` : '';
        const dishesHtml = (dishes || extra) ? `<div class="dishes">${dishes}${extra}</div>` : '';

        const tags = [];
        g.visits.forEach(v => (Array.isArray(v.tags) ? v.tags : []).forEach(t => { if (t && !tags.some(x => fold(x) === fold(t))) tags.push(t); }));
        const tagsHtml = tags.length ? `<div class="tags">${tags.map(t => `<span>#${escapeHtml(t)}</span>`).join('')}</div>` : '';

        const meta = [g.tipo, g.bairro, g.preco, g.last.data ? formatDateShort(g.last.data) : ''].filter(Boolean).map(escapeHtml).join(' · ');
        const n = g.visits.length;

        // Com foto: capa grande (a mais recente). Sem foto: ícone do tipo de comida.
        const coverHtml = g.fotos.length
            ? `<div class="cover entry-thumb">${imgHtml(g.fotos[0], IMG_COVER)}${g.fotos.length > 1 ? `<span class="thumb-count"><i class="fas fa-images"></i>${g.fotos.length}</span>` : ''}</div>`
            : '';
        const thumbHtml = g.fotos.length ? '' : `<div class="thumb"><i class="fas ${TIPO_ICONS[g.tipo] || 'fa-utensils'}"></i></div>`;

        // Só cards novos entram com animação (assim favoritar ou editar não faz a lista toda "pular")
        const isNew = !seenCardIds.has(g.key);
        seenCardIds.add(g.key);
        const pop = justFavorited.delete(g.key) && g.favorito;
        const key = escapeHtml(g.key);

        const card = document.createElement('article');
        card.className = `card entry-card${isNew ? ' enter' : ''}`;
        if (isNew) card.style.animationDelay = `${Math.min(index, 8) * 45}ms`;
        card.dataset.id = g.last.id;   // a visita mais recente
        card.dataset.key = g.key;
        card.innerHTML = `
            ${coverHtml}
            <div class="card-main">
                ${thumbHtml}
                <div class="card-info">
                    <h3 class="card-title">${escapeHtml(g.nome) || 'Sem nome'}</h3>
                    ${meta ? `<p class="card-meta${g.bairro ? ' wrap' : ''}">${meta}</p>` : ''}
                    ${faltaNota ? '<p class="card-falta"><i class="fas fa-lock"></i>Falta sua nota</p>' : ''}
                </div>
                <div class="score ${toneOf(g.avg)}" title="Nota média">${g.avg !== null ? fmtNota(g.avg) : '–'}</div>
            </div>
            ${dishesHtml}
            ${tagsHtml}
            <div class="card-foot">
                ${n > 1 ? `<span class="visit-count"><i class="fas fa-clock-rotate-left"></i>${n} visitas</span>` : '<span></span>'}
                <div class="card-actions">
                    <button type="button" class="icon-btn favorito-btn ${g.favorito ? 'on' : ''}${pop ? ' pop' : ''}" data-key="${key}" aria-pressed="${g.favorito}" aria-label="${g.favorito ? 'Remover dos favoritos' : 'Marcar como favorito'}"><i class="${g.favorito ? 'fas' : 'far'} fa-heart"></i></button>
                    ${g.endereco ? `<a href="${escapeHtml(getMapsUrl(g.endereco))}" target="_blank" rel="noopener" class="icon-btn maps-link" aria-label="Ver no mapa"><i class="fas fa-location-dot"></i></a>` : ''}
                    <button type="button" class="icon-btn share-btn" data-key="${key}" aria-label="Compartilhar recomendação"><i class="fas fa-share-nodes"></i></button>
                </div>
            </div>
        `;
        cardsList.appendChild(card);
    });
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    sortSelect.addEventListener('change', (e) => {
        estado.sortBy = e.target.value;
        syncSortLabel();
        renderCards();
    });
    updateFavoritosToggleUI();
    btnToggleFavoritos.addEventListener('click', () => {
        estado.filterFavoritos = !estado.filterFavoritos;
        updateFavoritosToggleUI();
        renderCards();
    });
    tabVisitados.addEventListener('click', () => setActiveTab('visitados'));
    tabDesejos.addEventListener('click', () => setActiveTab('desejos'));
    searchInput.addEventListener('input', (e) => {
        estado.searchTerm = fold(e.target.value);
        if (estado.currentTab === 'visitados') renderCards(); else renderWishlist();
    });
    notaPendenteEl.addEventListener('click', () => {
        const en = visitasPendentes()[0];
        if (en) openNotaModal(en.id);
    });
    // Tocar no card abre a tela do restaurante; os botões do card fazem só a ação deles.
    wishlistListEl.addEventListener('click', (e) => { if (e.target.closest('.limpar-busca')) limparBusca(); });
    cardsList.addEventListener('click', (e) => {
        if (e.target.closest('.limpar-busca')) { limparBusca(); return; }
        const mapsLink = e.target.closest('.maps-link');
        if (mapsLink) {
            e.stopPropagation();
            return; // deixa o link abrir o mapa numa nova aba normalmente
        }
        const favBtn = e.target.closest('.favorito-btn');
        if (favBtn) {
            e.stopPropagation();
            toggleFavoritoLugar(favBtn.dataset.key);
            return;
        }
        const shareBtn = e.target.closest('.share-btn');
        if (shareBtn) {
            e.stopPropagation();
            shareLugar(shareBtn.dataset.key);
            return;
        }
        const card = e.target.closest('.entry-card');
        if (!card || !card.dataset.id) return;
        const en = estado.entries.find(x => x.id === card.dataset.id);
        if (!en) return;
        // sem nome não dá pra agrupar visitas: abre direto a edição
        if (normalizeName(en.restaurante)) openProfileModal(en.restaurante);
        else openEditModal(en.id);
    });
}
