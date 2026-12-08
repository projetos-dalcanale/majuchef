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

// Coordenadas escritas no próprio link: "Estou aqui" (maps?q=lat,lng) ou link longo do Maps.
// No link longo, "!3d…!4d…" é o próprio lugar e "@lat,lng" é só o centro da tela.
// Link curto (maps.app.goo.gl) e endereço em texto não dizem onde fica: devolvem null.
export const coordsDeEndereco = (s) => {
    const q = coordsDoLink(s);
    if (q && valido(q.lat, q.lng)) return q;
    const m = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(s || '') || /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(s || '');
    if (!m || !/google\.[a-z.]+\/maps/i.test(s)) return null;
    const p = { lat: Number(m[1]), lng: Number(m[2]) };
    return valido(p.lat, p.lng) ? p : null;
};

// Link do Google Maps (curto ou longo) dentro de um texto colado; null se não tiver
const RE_LINK_MAPS = /https:\/\/(?:maps\.app\.goo\.gl\/|goo\.gl\/maps\/|(?:www\.)?google\.com(?:\.br)?\/maps|maps\.google\.com(?:\.br)?\/)[^\s<>"]*/i;
export const linkMapsDe = (s) => (RE_LINK_MAPS.exec(s || '') || [null])[0];

// Pergunta à função da Vercel (api/link-maps.js) onde fica o lugar do link.
// Devolve { lat, lng, texto }, { texto } (sem coordenadas) ou null (não achou); lança erro sem rede.
export const abrirLinkMaps = async (link) => {
    const res = await fetch('/api/link-maps?url=' + encodeURIComponent(link), { signal: AbortSignal.timeout(12000) });
    if (res.status === 400 || res.status === 404) return null;
    if (!res.ok) throw new Error('Função do link falhou: ' + res.status);
    const r = await res.json();
    const texto = typeof r.texto === 'string' ? r.texto : '';
    if (valido(r.lat, r.lng)) return { lat: r.lat, lng: r.lng, texto };
    return texto ? { texto } : null;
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

// Uma pergunta ao OpenStreetMap (Nominatim); null se não achou, erro se não deu para perguntar
const perguntarNominatim = async (url) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('Busca de endereço falhou: ' + res.status);
    const r = (await res.json())[0];
    const p = r && { lat: Number(r.lat), lng: Number(r.lon), nome: r.display_name || '' };
    return p && valido(p.lat, p.lng) ? p : null;
};
const caixa = (p, d) => `&viewbox=${p.lng - d},${p.lat + d},${p.lng + d},${p.lat - d}`;

// Procura um endereço, só no Brasil. Com "perto" (onde ficam os lugares de vocês), procura primeiro
// só ali (~15 km: endereço sem cidade não cai em outra cidade); se não achar, procura mais longe.
// Devolve { lat, lng, nome } ou null se não achou; lança erro se não deu para perguntar.
export const buscarEndereco = async (texto, perto) => {
    const base = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&accept-language=pt-BR&q=${encodeURIComponent(texto)}`;
    if (perto) {
        const aqui = await perguntarNominatim(base + caixa(perto, 0.15) + '&bounded=1');
        if (aqui) return aqui;
    }
    return perguntarNominatim(base + (perto ? caixa(perto, 0.3) : ''));
};
