// Tela de registro: sugestões de lugar, tipo e pratos, e "Estou aqui".
import { ask } from './dialogo.js';
import { estado } from './estado.js';
import { SORTERS } from './lista.js';
import { getRestaurantEntries } from './perfil.js';
import { $f, btnHere, dishSuggestionsEl, modal, nameError, placeInfoEl, placeSuggestionsEl, restauranteInput, saveDraft, tipoQuickEl } from './registro.js';
import { addPratoRow, pratosList } from './registro-campos.js';
import { TIPOS_COMIDA, escapeHtml, fold, isMapsLink, normalizeName, toast } from './util.js';
import { buscarBairro, textoLocal } from './valor-local.js';
import { criarPonto } from './mapa-ponto.js';

// "Achar no mapa" do registro (criado no iniciar)
export let pontoEntry = { atualizar() {} };

// ----- sugestões de lugar, tipo e pratos -----
export const knownPlaces = () => {
    const places = new Map();
    estado.entries.slice().sort(SORTERS.recentes).forEach(en => {
        const key = fold(en.restaurante);
        if (!key) return;
        if (!places.has(key)) places.set(key, { nome: en.restaurante.trim(), visitas: 0 });
        places.get(key).visitas++;
    });
    estado.wishlist.forEach(w => {
        const key = fold(w.nome);
        if (key && !places.has(key)) places.set(key, { nome: w.nome.trim(), visitas: 0 });
    });
    return places;
};

export const renderDishSuggestions = () => {
    const used = new Set([...pratosList.querySelectorAll('.prato-nome')].map(i => fold(i.value)));
    const names = new Map();
    if (!estado.isEditing) {
        getRestaurantEntries(restauranteInput.value).forEach(v => (v.pratos || []).forEach(p => {
            const key = fold(p.nome);
            if (key && !used.has(key)) names.set(key, p.nome);
        }));
    }
    dishSuggestionsEl.innerHTML = [...names.values()].slice(0, 6)
        .map(n => `<button type="button" class="chip" data-prato="${escapeHtml(n)}"><i class="fas fa-plus"></i>${escapeHtml(n)}</button>`).join('');
    dishSuggestionsEl.classList.toggle('hidden', !names.size);
};

export const updateHereLabel = () => {
    const local = textoLocal({ bairro: $f('f-bairro').value, cidade: $f('f-cidade').value });
    $f('here-label').textContent = !$f('f-endereco').value.trim() ? 'Estou aqui' : local ? `${local} ✓` : 'Endereço salvo ✓';
};

export const renderTipoQuick = (show) => {
    tipoQuickEl.classList.toggle('hidden', !show);
    tipoQuickEl.innerHTML = show ? TIPOS_COMIDA.map(t =>
        `<button type="button" class="chip ${$f('f-tipo').value === t ? 'is-active' : ''}" data-tipo="${escapeHtml(t)}" aria-pressed="${$f('f-tipo').value === t}">${escapeHtml(t)}</button>`).join('') : '';
};

export const onPlaceChange = () => {
    const key = fold(restauranteInput.value);
    const visits = key ? getRestaurantEntries(restauranteInput.value).sort(SORTERS.recentes) : [];

    if (!estado.isEditing) {
        // desfaz o preenchimento do lugar anterior (só o que a pessoa não mexeu)
        Object.entries(estado.autofill).forEach(([id, v]) => { if ($f(id).value === v) $f(id).value = ''; });
        estado.autofill = {};
        const desejo = !visits.length && key ? estado.wishlist.find(w => fold(w.nome) === key) : null;
        const fonte = visits.length ? visits : desejo ? [{ tipo: desejo.tipo, endereco: desejo.endereco || (isMapsLink(desejo.link) ? desejo.link : ''), lat: desejo.lat, lng: desejo.lng }] : [];
        const antes = $f('f-lat').value;
        [['f-tipo', 'tipo'], ['f-preco', 'preco'], ['f-endereco', 'endereco'], ['f-bairro', 'bairro'], ['f-cidade', 'cidade']].forEach(([id, campo]) => {
            const v = (fonte.find(x => x[campo]) || {})[campo];
            if (v && !$f(id).value) { $f(id).value = v; estado.autofill[id] = $f(id).value; }
        });
        // o ponto vem junto com o endereço do mesmo registro
        const comPonto = fonte.find(x => typeof x.lat === 'number' && typeof x.lng === 'number');
        if (comPonto && !$f('f-lat').value) {
            $f('f-lat').value = comPonto.lat; $f('f-lng').value = comPonto.lng;
            estado.autofill['f-lat'] = $f('f-lat').value; estado.autofill['f-lng'] = $f('f-lng').value;
        }
        if ($f('f-lat').value !== antes) pontoEntry.atualizar();
    }

    const places = knownPlaces();
    const found = places.get(key);
    // mesmo lugar escrito sem acento não conta como igual: sugerimos o nome salvo
    const exact = found && normalizeName(found.nome) === normalizeName(restauranteInput.value) ? found : null;
    const matches = (!estado.isEditing && key && !exact) ? [...places.entries()].filter(([k]) => k.includes(key)).slice(0, 5) : [];
    placeSuggestionsEl.innerHTML = matches.map(([, p]) =>
        `<button type="button" data-nome="${escapeHtml(p.nome)}"><span>${escapeHtml(p.nome)}</span><small>${p.visitas ? `${p.visitas} visita${p.visitas > 1 ? 's' : ''}` : 'Quero visitar'}</small></button>`).join('');
    placeSuggestionsEl.classList.toggle('hidden', !matches.length);

    let info = '';
    if (!estado.isEditing && visits.length) info = ['Já fomos ' + (visits.length > 1 ? visits.length + ' vezes' : '1 vez'), $f('f-tipo').value, $f('f-preco').value].filter(Boolean).join(' · ');
    else if (!estado.isEditing && exact && !exact.visitas) info = 'Está na lista Quero visitar';
    placeInfoEl.textContent = info;
    placeInfoEl.classList.toggle('hidden', !info);

    renderTipoQuick(!estado.isEditing && !!key && !visits.length);
    renderDishSuggestions();
    updateHereLabel();
};

// Preenche bairro e cidade pelas coordenadas. sobrescrever = false só completa campos vazios.
export const preencherLocal = async (lat, lng, id, sobrescrever, antes = () => {}) => {
    const r = await buscarBairro(lat, lng);
    if (id !== estado.draftId || modal.classList.contains('hidden')) return false;
    if (!r) return false;
    antes();
    [['f-bairro', r.bairro], ['f-cidade', r.cidade]].forEach(([campo, v]) => {
        if (sobrescrever || !$f(campo).value.trim()) { $f(campo).value = v; delete estado.autofill[campo]; }
    });
    updateHereLabel();
    return true;
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    pontoEntry = criarPonto({ endereco: 'f-endereco', lat: 'f-lat', lng: 'f-lng', area: $f('f-ponto') });
    restauranteInput.addEventListener('input', () => { nameError.classList.add('hidden'); onPlaceChange(); });
    restauranteInput.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const first = pratosList.querySelector('.prato-nome');
        if (first) first.focus();
    });
    placeSuggestionsEl.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-nome]');
        if (!b) return;
        restauranteInput.value = b.dataset.nome;
        nameError.classList.add('hidden');
        onPlaceChange();
    });
    tipoQuickEl.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-tipo]');
        if (!b) return;
        const select = $f('f-tipo');
        select.value = select.value === b.dataset.tipo ? '' : b.dataset.tipo;
        const scroll = tipoQuickEl.scrollLeft;
        renderTipoQuick(true);
        tipoQuickEl.scrollLeft = scroll;
    });
    dishSuggestionsEl.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-prato]');
        if (!b) return;
        const vazio = [...pratosList.querySelectorAll('.prato-row')]
            .find(r => !r.querySelector('.prato-nome').value.trim() && !r.querySelector('.prato-nota').value);
        const row = vazio || addPratoRow();
        row.querySelector('.prato-nome').value = b.dataset.prato;
        renderDishSuggestions();
    });
    ['f-endereco', 'f-bairro', 'f-cidade'].forEach(id => $f(id).addEventListener('input', updateHereLabel));
    // ----- "Estou aqui" -----
    btnHere.addEventListener('click', async () => {
        if (!navigator.geolocation) { toast('Este aparelho não informa a localização'); return; }
        const id = estado.draftId;   // se a tela mudar até a resposta chegar, ela é ignorada
        if ($f('f-endereco').value.trim()) {
            if (!(await ask({ title: 'Trocar o endereço?', message: 'O endereço preenchido vai ser trocado pela localização de agora.', ok: 'Trocar' }))) return;
            if (estado.draftId !== id || modal.classList.contains('hidden')) return;
        }
        btnHere.disabled = true;
        $f('here-label').textContent = 'Localizando…';
        navigator.geolocation.getCurrentPosition(async (pos) => {
            if (id !== estado.draftId) return;
            const { latitude, longitude } = pos.coords;
            $f('f-endereco').value = `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
            $f('f-lat').value = latitude.toFixed(6);
            $f('f-lng').value = longitude.toFixed(6);
            ['f-endereco', 'f-lat', 'f-lng'].forEach(c => delete estado.autofill[c]);
            pontoEntry.atualizar();
            btnHere.disabled = false;
            updateHereLabel();
            saveDraft();
            // bairro e cidade de agora (o lugar mudou, então troca o que estava)
            const achou = await preencherLocal(latitude, longitude, id, true);
            if (id !== estado.draftId || modal.classList.contains('hidden')) return;
            if (achou) saveDraft();
            else toast('Endereço salvo. O bairro dá para digitar em Mais detalhes.');
        }, () => {
            if (id !== estado.draftId) return;
            btnHere.disabled = false;
            updateHereLabel();
            toast('Não consegui pegar a localização');
        }, { enableHighAccuracy: true, timeout: 10000 });
    });
}
