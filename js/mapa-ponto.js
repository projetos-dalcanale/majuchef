// "Achar no mapa" nos formulários: procura o endereço, mostra o pino para conferir e deixa arrastar.
import { estado } from './estado.js';
import { ATRIBUICAO, TILES, abrirLinkMaps, buscarEndereco, buscarEnderecoGoogle, carregarLeaflet, coordsDeEndereco, enderecoDoGoogle, lerPonto, linkMapsDe, pontoDe } from './geo.js';
import { escapeHtml, toast } from './util.js';

// Centro dos lugares que já têm ponto: a busca prefere endereços por ali (mesma cidade)
const centroDosLugares = () => {
    const pts = [...estado.entries, ...estado.wishlist].map(pontoDe).filter(Boolean);
    if (!pts.length) return null;
    return { lat: pts.reduce((s, p) => s + p.lat, 0) / pts.length, lng: pts.reduce((s, p) => s + p.lng, 0) / pts.length };
};

// Endereço escrito do jeito do Google (copiado do Maps ou trazido pelo link) tem busca própria
const procurar = (texto, perto) => {
    const e = enderecoDoGoogle(texto);
    return e ? buscarEnderecoGoogle(e, perto) : buscarEndereco(texto, perto);
};

// endereco: campo de texto; lat/lng: ids dos campos ocultos; area: onde desenhar o status e o mapinha;
// reserva (opcional): campo de link usado quando o endereço está vazio e ele é do Google Maps
export const criarPonto = ({ endereco, lat, lng, area, reserva }) => {
    const $ = (id) => document.getElementById(id);
    let vez = 0;            // invalida buscas antigas (a tela foi reaberta ou mudou)
    let mini = null;        // mapinha do Leaflet, quando aberto
    let achado = '';        // o que a busca achou, para mostrar embaixo do mapinha
    let ultimoLink = '';    // link já procurado sozinho (colar de novo não repete)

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
        let texto = $(endereco).value.trim();
        if (!texto && reserva) texto = linkMapsDe($(reserva).value) || '';
        if (!texto) { toast('Escrevam o endereço ou colem o link do Google Maps'); return; }
        const direto = coordsDeEndereco(texto);
        if (direto) { definir(direto); desenhar(true); return; }
        if (!navigator.onLine) { toast('Sem internet para procurar o endereço agora'); return; }
        const minha = ++vez;
        const botao = area.querySelector('.ponto-achar');
        if (botao) { botao.disabled = true; botao.innerHTML = '<i class="fas fa-magnifying-glass"></i>Procurando…'; }
        const link = linkMapsDe(texto);
        let r;
        try {
            if (link) {
                // link do Google Maps: a função da Vercel diz onde fica (ou o nome e endereço, que procuramos)
                const l = await abrirLinkMaps(link);
                if (l && l.lat !== undefined) r = { lat: l.lat, lng: l.lng, nome: l.texto || 'Lugar do link' };
                else if (l && minha === vez) {
                    const achou = await procurar(l.texto, centroDosLugares());
                    r = achou && { ...achou, nome: l.texto };     // mostra o nome do restaurante, não o da rua
                } else r = null;
            } else r = await procurar(texto, centroDosLugares());
        } catch (err) { console.warn('Busca de endereço:', err); r = undefined; }
        if (minha !== vez) return;
        if (r === undefined) { toast('Não deu para procurar agora. Confiram a internet.'); desenhar(false); return; }
        if (!r && link) { toast('Não consegui achar o lugar desse link. Tentem digitar o endereço.'); desenhar(false); return; }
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
    // Mudar o texto não mexe no ponto; apagar tira. Link com coordenadas já vira ponto;
    // link do Google Maps sem coordenadas (o curto) é procurado sozinho, uma vez.
    $(endereco).addEventListener('input', () => {
        const v = $(endereco).value.trim();
        const direto = coordsDeEndereco(v);
        const link = linkMapsDe(v);
        if (!link) ultimoLink = '';      // tirou o link: colar de novo volta a procurar
        if (!v && lerPonto(lat, lng)) { vez++; definir(null); desenhar(false); }
        else if (direto) { definir(direto); desenhar(false); }
        else if (link && link !== ultimoLink && navigator.onLine) { ultimoLink = link; achar(); }
    });

    return { atualizar: () => { vez++; ultimoLink = ''; desenhar(false); } };
};
