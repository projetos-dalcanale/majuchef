// Localização dos lugares: ler coordenadas, distância, busca de endereço e a biblioteca do mapa (Leaflet).
import { coordsDoLink } from './valor-local.js';

// Imagens do mapa do OpenStreetMap (grátis; os créditos precisam aparecer no mapa)
export const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ATRIBUICAO = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

// Leaflet só carrega quando um mapa abre (o resto do app continua leve).
// O integrity garante que o arquivo do CDN é exatamente o esperado.
const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
const LEAFLET_JS = 'sha384-NElt3Op+9NBMCYaef5HxeJmU4Xeard/Lku8ek6hoPTvYkQPh3zLIrJP7KiRocsxO';
const LEAFLET_CSS = 'sha384-c6Rcwz4e4CITMbu/NBmnNS8yN2sC3cUElMEMfP3vqqKFp7GOYaaBBCqmaWBjmkjb';
let carregando = null;
export const carregarLeaflet = () => {
    if (window.L) return Promise.resolve(window.L);
    if (carregando) return carregando;
    if (!document.getElementById('leaflet-css')) {
        const css = Object.assign(document.createElement('link'), { id: 'leaflet-css', rel: 'stylesheet', href: LEAFLET + 'leaflet.min.css', integrity: LEAFLET_CSS, crossOrigin: 'anonymous' });
        document.head.append(css);
    }
    carregando = new Promise((ok, erro) => {
        const s = Object.assign(document.createElement('script'), { src: LEAFLET + 'leaflet.min.js', integrity: LEAFLET_JS, crossOrigin: 'anonymous' });
        s.onload = () => ok(window.L);
        s.onerror = () => { carregando = null; s.remove(); erro(new Error('O mapa (Leaflet) não carregou')); };
        document.head.append(s);
    });
    return carregando;
};

const valido = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

// Coordenadas escritas no próprio link: "Estou aqui" (maps?q=lat,lng) ou link longo do Maps (@lat,lng).
// Link curto (maps.app.goo.gl) e endereço em texto não dizem onde fica: devolvem null.
export const coordsDeEndereco = (s) => {
    const q = coordsDoLink(s);
    if (q && valido(q.lat, q.lng)) return q;
    const m = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(s || '');
    if (!m || !/google\.[a-z.]+\/maps/i.test(s)) return null;
    const p = { lat: Number(m[1]), lng: Number(m[2]) };
    return valido(p.lat, p.lng) ? p : null;
};

// Onde fica o lugar. Com o campo "lat" gravado vale ele (null = tirado do mapa);
// registro antigo, sem o campo, usa as coordenadas do link.
export const pontoDe = (item) => {
    if (!item) return null;
    if ('lat' in item) return valido(item.lat, item.lng) ? { lat: item.lat, lng: item.lng } : null;
    return coordsDeEndereco(item.endereco) || coordsDeEndereco(item.link);
};

// Ponto guardado nos campos ocultos do formulário
export const lerPonto = (idLat, idLng) => {
    const lat = parseFloat(document.getElementById(idLat).value), lng = parseFloat(document.getElementById(idLng).value);
    return valido(lat, lng) ? { lat, lng } : null;
};

// Distância em linha reta (km)
export const distanciaKm = (a, b) => {
    const rad = (g) => g * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};
export const fmtDistancia = (km) => {
    if (km < 1) return `${Math.max(10, Math.round(km * 100) * 10)} m`;
    if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
    return `${Math.round(km)} km`;
};

// Procura um endereço no OpenStreetMap (Nominatim), só no Brasil, com preferência para perto de "perto".
// Devolve { lat, lng, nome } ou null se não achou; lança erro se não deu para perguntar.
export const buscarEndereco = async (texto, perto) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
        let url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&accept-language=pt-BR&q=${encodeURIComponent(texto)}`;
        if (perto) url += `&viewbox=${perto.lng - 0.3},${perto.lat + 0.3},${perto.lng + 0.3},${perto.lat - 0.3}`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error('Busca de endereço falhou: ' + res.status);
        const r = (await res.json())[0];
        const p = r && { lat: Number(r.lat), lng: Number(r.lon), nome: r.display_name || '' };
        return p && valido(p.lat, p.lng) ? p : null;
    } finally {
        clearTimeout(timer);
    }
};
