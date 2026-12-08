// Função da Vercel: GET /api/link-maps?url=<link do Google Maps>
// O app não consegue abrir o link curto (maps.app.goo.gl) sozinho; aqui seguimos os redirecionamentos
// e devolvemos só onde fica o lugar: { lat, lng, texto } ou { texto } (nome/endereço, sem coordenadas).
// Não guarda nada, não usa chave e só aceita links do Google Maps.

// O link é do Google Maps? (https, só os sites do Maps; nada de "google.com.outro-site")
const ehGoogleMaps = (u) => {
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    const h = u.hostname.toLowerCase(), p = u.pathname;
    if (h === 'maps.app.goo.gl') return true;
    if (h === 'goo.gl') return p.startsWith('/maps/');
    if (/^maps\.google\.com(\.br)?$/.test(h)) return true;
    if (/^(www\.)?google\.com(\.br)?$/.test(h)) return p === '/maps' || p.startsWith('/maps/');
    return false;
};

const valido = (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
const NUM = '(-?\\d+(?:\\.\\d+)?)';

// Lê o lugar escrito no link: "!3d…!4d…" é o próprio lugar; "@lat,lng" é o centro da tela; "q=" pode ter os dois.
const lerDestino = (href) => {
    let u;
    try { u = new URL(href); } catch { return null; }
    const m = new RegExp(`!3d${NUM}!4d${NUM}`).exec(href) || new RegExp(`@${NUM},${NUM}`).exec(href);
    let p = m ? { lat: Number(m[1]), lng: Number(m[2]) } : null;
    const q = (u.searchParams.get('q') || u.searchParams.get('query') || u.searchParams.get('ll') || '').trim();
    const mq = new RegExp(`^${NUM}\\s*,\\s*${NUM}$`).exec(q);
    if (!p && mq) p = { lat: Number(mq[1]), lng: Number(mq[2]) };
    if (p && !valido(p)) p = null;
    let texto = '';
    const lugar = /\/maps\/place\/([^/?#]+)/.exec(u.pathname);
    if (lugar) {
        try { texto = decodeURIComponent(lugar[1].replace(/\+/g, ' ')); } catch { texto = lugar[1].replace(/\+/g, ' '); }
    } else if (q && !mq) texto = q;
    texto = texto.trim().slice(0, 200);
    if (!p && !texto) return null;
    return p ? (texto ? { ...p, texto } : p) : { texto };
};

class Recusado extends Error {}

// Segue o link curto, um redirecionamento por vez (no máximo 6), sem sair do Google Maps.
const resolver = async (link, fetchFn = fetch) => {
    let u = new URL(link);
    if (!ehGoogleMaps(u)) throw new Recusado('Não é link do Google Maps');
    for (let volta = 0; volta < 6; volta++) {
        const d = lerDestino(u.href);
        if (d && d.lat !== undefined) return d;
        const curto = u.hostname === 'maps.app.goo.gl' || u.hostname === 'goo.gl';
        if (!curto) return d;                    // link longo sem coordenadas: só o texto (ou nada)
        const r = await fetchFn(u.href, {
            redirect: 'manual',
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MajuChef)' },
            signal: AbortSignal.timeout(6000)
        });
        const destino = r.status >= 300 && r.status < 400 && r.headers.get('location');
        if (!destino) return null;
        const prox = new URL(destino, u);
        if (!ehGoogleMaps(prox)) throw new Recusado('O link levou para fora do Google Maps');
        u = prox;
    }
    throw new Recusado('Redirecionamentos demais');
};

const enviar = (res, codigo, corpo, guardar) => {
    res.statusCode = codigo;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    // resposta boa fica 1 dia no cache da Vercel (o mesmo link não volta ao Google)
    res.setHeader('Cache-Control', guardar ? 'public, max-age=0, s-maxage=86400' : 'no-store');
    res.end(JSON.stringify(corpo));
};

const tratar = async (req, res, fetchFn = fetch) => {
    const pedido = new URL(req.url, 'https://majuchef.local').searchParams.get('url') || '';
    let u;
    try { u = new URL(pedido.trim()); } catch { return enviar(res, 400, { erro: 'Link inválido' }); }
    if (!ehGoogleMaps(u)) return enviar(res, 400, { erro: 'Só links do Google Maps' });
    let r;
    try { r = await resolver(u.href, fetchFn); }
    catch (e) {
        if (e instanceof Recusado) return enviar(res, 404, { erro: 'Não achei o lugar nesse link' });
        return enviar(res, 502, { erro: 'O Google não respondeu agora' });
    }
    if (!r) return enviar(res, 404, { erro: 'Não achei o lugar nesse link' });
    return enviar(res, 200, r, true);
};

// A Vercel chama a função exportada; o resto fica exposto para o teste (tests/node-link-maps.js)
module.exports = (req, res) => tratar(req, res);
Object.assign(module.exports, { ehGoogleMaps, lerDestino, resolver, tratar });
