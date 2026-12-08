// "Achar no mapa" nos formulários: procura o endereço, mostra o pino para conferir e deixa arrastar.
import { estado } from './estado.js';
import { ATRIBUICAO, TILES, buscarEndereco, carregarLeaflet, coordsDeEndereco, lerPonto, pontoDe } from './geo.js';
import { escapeHtml, toast } from './util.js';

// Centro dos lugares que já têm ponto: a busca prefere endereços por ali (mesma cidade)
const centroDosLugares = () => {
    const pts = [...estado.entries, ...estado.wishlist].map(pontoDe).filter(Boolean);
    if (!pts.length) return null;
    return { lat: pts.reduce((s, p) => s + p.lat, 0) / pts.length, lng: pts.reduce((s, p) => s + p.lng, 0) / pts.length };
};

// endereco: campo de texto; lat/lng: ids dos campos ocultos; area: onde desenhar o status e o mapinha
export const criarPonto = ({ endereco, lat, lng, area }) => {
    const $ = (id) => document.getElementById(id);
    let vez = 0;            // invalida buscas antigas (a tela foi reaberta ou mudou)
    let mini = null;        // mapinha do Leaflet, quando aberto
    let achado = '';        // o que a busca achou, para mostrar embaixo do mapinha

    const definir = (p) => {
        $(lat).value = p ? p.lat.toFixed(6) : '';
        $(lng).value = p ? p.lng.toFixed(6) : '';
        $(lat).dispatchEvent(new Event('input', { bubbles: true }));   // o rascunho e o "mudou?" percebem
    };
    const fecharMini = () => { if (mini) { mini.remove(); mini = null; } };
    const desenhar = (comMapa) => {
        const p = lerPonto(lat, lng);
        if (!comMapa) { fecharMini(); achado = ''; }
        area.innerHTML = p
            ? `<div class="ponto-linha"><span class="ponto-status"><i class="fas fa-location-dot"></i>No mapa</span>
                <button type="button" class="link-btn ponto-ajustar">Ajustar</button>
                <button type="button" class="link-btn ponto-tirar">Tirar do mapa</button></div>
               ${comMapa ? `<div class="ponto-mapa"></div><p class="hint ponto-achado">${achado ? `${escapeHtml(achado)} · ` : ''}Arraste o pino se precisar.</p>` : ''}`
            : `<button type="button" class="btn btn-ghost btn-sm btn-block ponto-achar"><i class="fas fa-map-location-dot"></i>Achar no mapa</button>`;
        if (p && comMapa) abrirMini(p);
    };
    const abrirMini = async (p) => {
        const minha = vez;
        let L;
        try { L = await carregarLeaflet(); }
        catch (err) { console.warn(err); toast('O mapa não carregou agora. O ponto ficou salvo.'); return; }
        const el = area.querySelector('.ponto-mapa');
        if (minha !== vez || !el) return;
        fecharMini();
        mini = L.map(el, { zoomControl: false, attributionControl: true }).setView([p.lat, p.lng], 17);
        L.tileLayer(TILES, { maxZoom: 19, attribution: ATRIBUICAO }).addTo(mini);
        const pino = L.marker([p.lat, p.lng], {
            draggable: true, title: 'Arraste se precisar',
            icon: L.divIcon({ className: 'pino-wrap', html: '<span class="pino pino-novo"><i class="fas fa-location-dot"></i></span>', iconSize: [36, 36], iconAnchor: [18, 34] })
        }).addTo(mini);
        pino.on('dragend', () => { const ll = pino.getLatLng(); definir({ lat: ll.lat, lng: ll.lng }); });
        setTimeout(() => mini && mini.invalidateSize(), 60);
    };
    const achar = async () => {
        const texto = $(endereco).value.trim();
        if (!texto) { toast('Escrevam o endereço primeiro'); return; }
        const direto = coordsDeEndereco(texto);
        if (direto) { definir(direto); desenhar(true); return; }
        if (!navigator.onLine) { toast('Sem internet para procurar o endereço agora'); return; }
        const minha = ++vez;
        const botao = area.querySelector('.ponto-achar');
        if (botao) { botao.disabled = true; botao.innerHTML = '<i class="fas fa-magnifying-glass"></i>Procurando…'; }
        let r;
        try { r = await buscarEndereco(texto, centroDosLugares()); }
        catch (err) { console.warn('Busca de endereço:', err); r = undefined; }
        if (minha !== vez) return;
        if (r === undefined) { toast('Não deu para procurar agora. Confiram a internet.'); desenhar(false); return; }
        if (!r) { toast('Não achei esse endereço. Tentem com número e cidade.'); desenhar(false); return; }
        definir(r);
        achado = r.nome;
        desenhar(true);
    };

    area.addEventListener('click', (e) => {
        if (e.target.closest('.ponto-achar')) achar();
        else if (e.target.closest('.ponto-ajustar')) desenhar(true);
        else if (e.target.closest('.ponto-tirar')) { vez++; definir(null); desenhar(false); }
    });
    // Mudar o texto não mexe no ponto; apagar tira. Link com coordenadas já vira ponto.
    $(endereco).addEventListener('input', () => {
        const v = $(endereco).value.trim();
        const direto = coordsDeEndereco(v);
        if (!v && lerPonto(lat, lng)) { vez++; definir(null); desenhar(false); }
        else if (direto) { definir(direto); desenhar(false); }
    });

    return { atualizar: () => { vez++; desenhar(false); } };
};
