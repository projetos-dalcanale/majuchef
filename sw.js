// Service worker do MajuChef: deixa o app abrir sem internet.
// - Página (index.html) e o código do app (css/, js/): rede primeiro (sempre a versão mais nova)
//   e cache se estiver offline; página e código nunca ficam de versões diferentes (veja codigoDoApp).
// - Arquivos estáticos, fontes, bibliotecas e fotos: respondem do cache na hora e atualizam em segundo plano.
// Os dados (Firestore) não passam por aqui: o próprio Firebase guarda uma cópia offline.

const SHELL_CACHE = 'majuchef-shell-v4';   // troque o número ao mudar a lista de arquivos abaixo
const RUNTIME_CACHE = 'majuchef-runtime-v1';
const PHOTO_CACHE = 'majuchef-photos-v1';
const MAX_PHOTOS = 150;
// Ao criar, renomear ou apagar um arquivo em js/ ou css/, atualize esta lista (o tests/test-modulos.js confere).
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'css/app.css',
    'js/album.js', 'js/auth.js', 'js/backup.js', 'js/compartilhar.js', 'js/desejos.js', 'js/desfazer.js',
    'js/dialogo.js', 'js/elementos.js', 'js/erros.js', 'js/estado.js', 'js/filtros.js', 'js/firebase.js', 'js/fotos.js',
    'js/geo.js', 'js/lista.js', 'js/main.js', 'js/mapa.js', 'js/mapa-ponto.js', 'js/minha-nota.js', 'js/notas.js', 'js/offline.js', 'js/perfil.js',
    'js/registro-campos.js', 'js/registro-lugar.js', 'js/registro.js', 'js/resumo.js', 'js/roleta.js', 'js/tela.js',
    'js/util.js', 'js/valor-local.js', 'js/versao.js', 'js/visualizador.js'];
const KEEP = [SHELL_CACHE, RUNTIME_CACHE, PHOTO_CACHE];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// A página e o código (js/, css/) precisam ser da mesma versão. Se a página veio do cache
// (sem internet ou sinal fraco), o código também vem do cache por um minuto; se veio da rede,
// o código espera a rede, sem limite de tempo.
const PAGINA_DO_CACHE_MS = 60 * 1000;
let paginaDoCacheAte = 0;

const networkFirst = async (request) => {
    const cache = await caches.open(SHELL_CACHE);
    try {
        const response = await Promise.race([
            fetch(request),
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000))
        ]);
        if (response && response.ok) cache.put('index.html', response.clone());
        paginaDoCacheAte = 0;
        return response;
    } catch (err) {
        paginaDoCacheAte = Date.now() + PAGINA_DO_CACHE_MS;
        return (await cache.match('index.html')) || (await cache.match('./')) || Response.error();
    }
};

const codigoDoApp = async (request) => {
    const cache = await caches.open(SHELL_CACHE);
    if (Date.now() < paginaDoCacheAte) {
        const guardado = await cache.match(request);
        if (guardado) return guardado;
    }
    try {
        const response = await fetch(request);
        if (response && response.ok) cache.put(request, response.clone());
        return response;
    } catch (err) {
        return (await cache.match(request)) || Response.error();
    }
};

const trim = async (cacheName, max) => {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
};

// Firebase vem de /firebasejs/<versão>/...: quando uma versão nova é guardada,
// apaga as versões antigas (só depois de salvar a nova, para nunca ficar sem nenhuma offline).
const isFirebase = (url) => url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
const versaoFirebase = (url) => url.pathname.split('/')[2];
const limparFirebaseAntigo = async (cache, url) => {
    if (!isFirebase(url)) return;
    for (const req of await cache.keys()) {
        const u = new URL(req.url);
        if (isFirebase(u) && versaoFirebase(u) !== versaoFirebase(url)) await cache.delete(req);
    }
};

const staleWhileRevalidate = async (request, cacheName, limit) => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    const update = fetch(request).then((response) => {
        if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone())
                .then(() => limit && trim(cacheName, limit))
                .then(() => limparFirebaseAntigo(cache, new URL(request.url)));
        }
        return response;
    }).catch(() => null);
    return cached || (await update) || Response.error();
};

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (request.mode === 'navigate') {
        event.respondWith(networkFirst(request));
        return;
    }
    if (url.origin === self.location.origin) {
        if (/\.(js|css)$/.test(url.pathname)) { event.respondWith(codigoDoApp(request)); return; }
        if (/\.(png|webmanifest|svg|ico)$/.test(url.pathname)) event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
        return;
    }
    if (url.hostname === 'res.cloudinary.com') {
        event.respondWith(staleWhileRevalidate(request, PHOTO_CACHE, MAX_PHOTOS));
        return;
    }
    const cdn = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)
        || isFirebase(url);
    if (cdn) event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE));
});
