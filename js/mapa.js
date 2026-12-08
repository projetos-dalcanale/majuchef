// Tela do mapa: visitas e desejos no mapa, lista "Perto de vocês" e "Contar daqui".
import { goVisitWishlistItem, querMuito } from './desejos.js';
import { estado } from './estado.js';
import { ATRIBUICAO, TILES, carregarLeaflet, distanciaKm, fmtDistancia, pontoDe } from './geo.js';
import { groupVisits } from './lista.js';
import { fmtNota, toneOf } from './notas.js';
import { escapeHtml, linkInfo, toast } from './util.js';

export const mapaModal = document.getElementById('mapa-modal');
const areaEl = document.getElementById('mapa-area');
const listaEl = document.getElementById('mapa-lista');
const faltamEl = document.getElementById('mapa-faltam');
const filtrosEl = document.getElementById('mapa-filtros');
const origemEl = document.getElementById('mapa-origem');
const avisoEl = document.getElementById('mapa-aviso');

let L = null, mapa = null, camada = null;
let filtro = 'todos';          // 'todos' | 'visitas' | 'desejos'
let aqui = null;               // onde vocês estão (não é salvo)
let ponto = null;              // ponto escolhido segurando o dedo no mapa (não é salvo)
let local = 'pedindo';         // 'pedindo' | 'ok' | 'negado'
let mapaFalhou = false;
let verFaltam = false;
let vez = 0;                   // respostas de uma abertura antiga são ignoradas
let porKey = new Map();
const marcadores = new Map();

// Todos os lugares, cada um com seu ponto (ou null)
const lugares = () => [
    ...groupVisits(estado.entries).map(g => {
        const v = g.visits.find(x => pontoDe(x));
        return { key: 'v:' + g.key, tipo: 'visita', nome: g.nome || 'Sem nome', ponto: v ? pontoDe(v) : null, avg: g.avg, sub: g.tipo, g };
    }),
    ...estado.wishlist.map(w => ({ key: 'd:' + w.id, tipo: 'desejo', nome: w.nome || 'Sem nome', ponto: pontoDe(w), quero: querMuito(w), sub: w.tipo, w }))
];
const origem = () => ponto || aqui;

const pinoHtml = (i) => i.tipo === 'visita'
    ? `<span class="pino pino-visita ${toneOf(i.avg)}">${i.avg !== null ? fmtNota(i.avg) : '–'}</span>`
    : `<span class="pino pino-desejo"><i class="fas fa-bookmark"></i>${i.quero ? '<i class="fas fa-fire"></i>' : ''}</span>`;

const baloaoHtml = (i) => {
    const nome = `<b class="balao-nome">${escapeHtml(i.nome)}</b>`;
    if (i.tipo === 'visita') {
        const info = [i.sub, i.avg !== null ? `média ${fmtNota(i.avg)}` : '', `${i.g.visits.length} visita${i.g.visits.length > 1 ? 's' : ''}`].filter(Boolean).map(escapeHtml).join(' · ');
        return `${nome}<span class="balao-info">${info}</span>
            <button type="button" class="btn btn-soft btn-sm btn-block mapa-abrir" data-key="${escapeHtml(i.key)}">Abrir</button>`;
    }
    const w = i.w, link = w.link ? linkInfo(w.link) : null;
    return `${nome}<span class="balao-info">${escapeHtml([w.tipo, i.quero ? 'Quero muito' : ''].filter(Boolean).join(' · '))}</span>
        ${w.motivo ? `<span class="balao-motivo">${escapeHtml(w.motivo)}</span>` : ''}
        ${link ? `<a class="balao-link" href="${escapeHtml(w.link)}" target="_blank" rel="noopener noreferrer"><i class="${link.icon}"></i>${link.label}</a>` : ''}
        <div class="balao-acoes">
            <button type="button" class="btn btn-soft btn-sm mapa-editar" data-id="${escapeHtml(w.id)}">Editar</button>
            <button type="button" class="btn btn-primary btn-sm mapa-ja-fomos" data-id="${escapeHtml(w.id)}">Já fomos!</button>
        </div>`;
};

// dx, dy: deslocamento na tela (px), quando o pino divide o lugar com outros
const icone = (html, tam = 38, dx = 0, dy = 0) => L.divIcon({ className: 'pino-wrap', html, iconSize: [tam, tam], iconAnchor: [tam / 2 - dx, tam / 2 - dy], popupAnchor: [dx, dy - tam / 2] });

// Pinos que se encostam na tela (mesmo lugar ou muito perto) ficam lado a lado, centrados no ponto;
// ao aproximar, os que se separaram de verdade voltam para o lugar exato. Refeito a cada zoom.
const PERTO_PX = 30, PASSO_PX = 40;
const espalhar = () => {
    if (!mapa) return;
    const pinos = [...marcadores.values()].map(m => ({ m, p: mapa.latLngToLayerPoint(m.getLatLng()) }));
    const usados = new Set();
    pinos.forEach((a) => {
        if (usados.has(a)) return;
        const grupo = pinos.filter(b => !usados.has(b) && a.p.distanceTo(b.p) < PERTO_PX);
        // centro do grupo: os pinos ficam numa linha só, a partir dele
        const cx = grupo.reduce((s, b) => s + b.p.x, 0) / grupo.length;
        const cy = grupo.reduce((s, b) => s + b.p.y, 0) / grupo.length;
        grupo.forEach((b, k) => {
            usados.add(b);
            const dx = Math.round(cx + (k - (grupo.length - 1) / 2) * PASSO_PX - b.p.x);
            const dy = Math.round(cy - b.p.y);
            if (b.m.dx !== dx || b.m.dy !== dy) { b.m.dx = dx; b.m.dy = dy; b.m.setIcon(icone(b.m.html, 38, dx, dy)); }
        });
    });
};

const desenharPinos = (com) => {
    if (!mapa) return;
    camada.clearLayers();
    marcadores.clear();
    com.forEach(i => {
        const m = L.marker([i.ponto.lat, i.ponto.lng], { icon: icone(pinoHtml(i)), title: i.nome, riseOnHover: true })
            .bindPopup(baloaoHtml(i), { maxWidth: 240, minWidth: 200 });
        m.html = pinoHtml(i); m.dx = 0; m.dy = 0;
        camada.addLayer(m);
        marcadores.set(i.key, m);
    });
    espalhar();
    if (aqui) camada.addLayer(L.marker([aqui.lat, aqui.lng], { icon: icone('<span class="pino pino-eu"></span>', 22), interactive: false, zIndexOffset: 1000 }));
    if (ponto) camada.addLayer(L.marker([ponto.lat, ponto.lng], { icon: icone('<span class="pino pino-origem"><i class="fas fa-location-crosshairs"></i></span>', 34), interactive: false, zIndexOffset: 900 }));
};

const enquadrar = () => {
    if (!mapa) return;
    const o = origem();
    const pts = [...marcadores.values()].map(m => m.getLatLng());
    if (o && pts.length) {
        const pertos = pts.sort((a, b) => distanciaKm(o, a) - distanciaKm(o, b)).slice(0, 5);
        mapa.fitBounds(L.latLngBounds([[o.lat, o.lng], ...pertos]), { padding: [36, 36], maxZoom: 15 });
    } else if (o) mapa.setView([o.lat, o.lng], 14);
    else if (pts.length) mapa.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 15 });
    else mapa.setView([-15.79, -47.88], 4);
};

const avisar = () => {
    const msgs = [];
    if (!navigator.onLine) msgs.push('Sem internet: o mapa pode não aparecer, mas a lista funciona.');
    else if (mapaFalhou) msgs.push('O mapa não carregou agora, mas a lista funciona.');
    if (local === 'pedindo') msgs.push('Procurando onde vocês estão…');
    else if (local === 'negado' && !ponto) msgs.push('Sem a localização, a lista vai por nome. Segurem o dedo no mapa para contar de um ponto.');
    avisoEl.textContent = msgs.join(' ');
    avisoEl.classList.toggle('hidden', !msgs.length);
};

export const renderMapa = () => {
    const todos = lugares().filter(i => filtro === 'todos' || (filtro === 'visitas') === (i.tipo === 'visita'));
    porKey = new Map(todos.map(i => [i.key, i]));
    const o = origem();
    const com = todos.filter(i => i.ponto), sem = todos.filter(i => !i.ponto);
    com.forEach(i => { i.km = o ? distanciaKm(o, i.ponto) : null; });
    com.sort((a, b) => o ? a.km - b.km : a.nome.localeCompare(b.nome, 'pt-BR'));

    filtrosEl.querySelectorAll('.chip').forEach(c => {
        c.classList.toggle('is-active', c.dataset.filtro === filtro);
        c.setAttribute('aria-pressed', c.dataset.filtro === filtro);
    });
    origemEl.classList.toggle('hidden', !ponto);
    origemEl.innerHTML = ponto ? `<i class="fas fa-location-crosshairs"></i>Contando de um ponto do mapa · <u>${aqui ? 'voltar para onde estão' : 'tirar o ponto'}</u>` : '';
    avisar();

    listaEl.innerHTML = com.length
        ? `<h3 class="mapa-titulo">${o ? (ponto ? 'Perto do ponto' : 'Perto de vocês') : 'No mapa'}</h3>` + com.map(i => `
            <button type="button" class="mapa-item" data-key="${escapeHtml(i.key)}">
                <span class="mapa-pino">${pinoHtml(i)}</span>
                <span class="mapa-texto"><span class="mapa-nome">${escapeHtml(i.nome)}</span><span class="mapa-sub">${escapeHtml([i.tipo === 'visita' ? 'Já fomos' : 'Quero visitar', i.sub].filter(Boolean).join(' · '))}</span></span>
                ${i.km !== null ? `<span class="mapa-dist">${fmtDistancia(i.km)}</span>` : ''}
            </button>`).join('')
        : '<p class="mapa-vazio">Nenhum lugar no mapa ainda. Coloquem o endereço nos lugares abaixo.</p>';

    faltamEl.innerHTML = sem.length ? `
        <button type="button" class="mapa-faltam-btn" aria-expanded="${verFaltam}"><i class="fas fa-circle-question"></i>${sem.length} ${sem.length === 1 ? 'lugar ainda sem localização' : 'lugares ainda sem localização'} · ${verFaltam ? 'Esconder' : 'Ver quais'}</button>
        ${verFaltam ? sem.map(i => `<button type="button" class="mapa-sem" data-key="${escapeHtml(i.key)}"><span>${escapeHtml(i.nome)}</span><small>${i.tipo === 'visita' ? 'Já fomos' : 'Quero visitar'} · pôr endereço</small></button>`).join('') : ''}` : '';

    desenharPinos(com);
};

const pedirLocal = (minha) => {
    local = 'pedindo';
    if (!navigator.geolocation) { local = 'negado'; return; }
    navigator.geolocation.getCurrentPosition((pos) => {
        if (minha !== vez) return;
        aqui = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        local = 'ok';
        renderMapa();
        enquadrar();
    }, () => {
        if (minha !== vez) return;
        local = 'negado';
        renderMapa();
        enquadrar();
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
};

const criarMapa = () => {
    if (mapa) return;
    mapa = L.map(areaEl, { zoomControl: true, attributionControl: true }).setView([-15.79, -47.88], 4);
    L.tileLayer(TILES, { maxZoom: 19, attribution: ATRIBUICAO }).addTo(mapa);
    camada = L.layerGroup().addTo(mapa);
    mapa.on('zoomend', espalhar);
    // segurar o dedo (ou clique direito): a distância passa a contar dali
    mapa.on('contextmenu', (e) => {
        ponto = { lat: e.latlng.lat, lng: e.latlng.lng };
        renderMapa();
        toast('Distâncias contando deste ponto');
    });
};

window.openMapaModal = async () => {
    const minha = ++vez;
    aqui = null; ponto = null; mapaFalhou = false; verFaltam = false;
    mapaModal.classList.remove('hidden');
    mapaModal.classList.add('flex');
    pedirLocal(minha);
    renderMapa();
    try {
        L = await carregarLeaflet();
    } catch (err) {
        console.warn(err);
        if (minha === vez) { mapaFalhou = true; avisar(); }
        return;
    }
    if (minha !== vez || mapaModal.classList.contains('hidden')) return;
    criarMapa();
    mapa.invalidateSize();
    renderMapa();
    enquadrar();
    setTimeout(() => { if (mapa && minha === vez) mapa.invalidateSize(); }, 350);   // depois da animação da tela
};

window.closeMapaModal = () => {
    vez++;
    if (mapa) mapa.closePopup();
    mapaModal.classList.add('hidden');
    mapaModal.classList.remove('flex');
};

// Visitas ou desejos mudaram (snapshot): redesenha se a tela estiver aberta
window.atualizarMapa = () => { if (!mapaModal.classList.contains('hidden')) renderMapa(); };

const abrirLugar = (i) => {
    if (i.tipo === 'visita') window.openEditModal(i.g.last.id);
    else window.openWishlistEditModal(i.w.id);
};

// Liga eventos (chamado pelo main.js).
export function iniciar() {
    document.getElementById('btn-mapa').addEventListener('click', window.openMapaModal);
    filtrosEl.addEventListener('click', (e) => {
        const c = e.target.closest('.chip[data-filtro]');
        if (!c) return;
        filtro = c.dataset.filtro;
        renderMapa();
        if (!origem()) enquadrar();
    });
    origemEl.addEventListener('click', () => { ponto = null; renderMapa(); enquadrar(); });
    listaEl.addEventListener('click', (e) => {
        const b = e.target.closest('.mapa-item');
        const i = b && porKey.get(b.dataset.key);
        if (!i) return;
        const m = marcadores.get(i.key);
        if (!m) { abrirLugar(i); return; }   // mapa não carregou: vai direto para o lugar
        // sem animação: o balão ajusta a posição na hora e não abre cortado
        mapa.setView(m.getLatLng(), Math.max(mapa.getZoom(), 15), { animate: false });
        m.openPopup();
        areaEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    faltamEl.addEventListener('click', (e) => {
        if (e.target.closest('.mapa-faltam-btn')) { verFaltam = !verFaltam; renderMapa(); return; }
        const b = e.target.closest('.mapa-sem');
        const i = b && porKey.get(b.dataset.key);
        if (i) abrirLugar(i);
    });
    // Botões dos balões: o Leaflet não deixa o clique subir, então escutamos na "descida" (captura)
    areaEl.addEventListener('click', (e) => {
        const abrir = e.target.closest('.mapa-abrir'), editar = e.target.closest('.mapa-editar'), fomos = e.target.closest('.mapa-ja-fomos');
        if (abrir) { const i = porKey.get(abrir.dataset.key); if (i) window.openProfileModal(i.g.nome); }
        else if (editar) window.openWishlistEditModal(editar.dataset.id);
        else if (fomos) goVisitWishlistItem(fomos.dataset.id);
    }, true);
}
