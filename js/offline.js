// Sem internet: barra de aviso, gravação que não espera o servidor e fila de fotos no IndexedDB.
import { renderWishlist } from './desejos.js';
import { desfazerAtual } from './desfazer.js';
import { estado } from './estado.js';
import { arrayUnion, db, doc, updateDoc } from './firebase.js';
import { uploadPhotoToCloudinary } from './fotos.js';
import { refreshProfile } from './perfil.js';
import { toast } from './util.js';

// ===================== CONEXÃO =====================
export const offlineBar = document.getElementById('offline-bar');
export const updateOnlineUI = () => offlineBar.classList.toggle('hidden', navigator.onLine);
// Sem internet o Firestore guarda a escrita e envia depois; a promessa só resolve com a internet de volta.
// Por isso, offline, não esperamos por ela (senão o botão ficaria travado em "Salvando...").
export const commitWrite = (promise) => {
    if (navigator.onLine) return promise;
    promise.catch((err) => console.error('Erro ao sincronizar depois:', err));
    return Promise.resolve();
};

// ===================== FOTOS ESPERANDO INTERNET =====================
// Sem internet (ou se o envio falhar), a foto já reduzida fica guardada no aparelho
// e sobe sozinha quando a conexão voltar; aí entra nas fotos da visita ou do desejo.
export const FILA = 'fotos-pendentes';
export let filaDb = null;
export const abrirFila = () => filaDb || (filaDb = new Promise((res, rej) => {
    const r = indexedDB.open('majuchef', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(FILA, { keyPath: 'key', autoIncrement: true });
    r.onsuccess = () => res(r.result);
    r.onerror = () => { filaDb = null; rej(r.error); };
}));
export const naFila = async (modo, fn) => {
    const db = await abrirFila();
    return new Promise((res, rej) => {
        const tx = db.transaction(FILA, modo);
        const q = fn(tx.objectStore(FILA));
        tx.oncomplete = () => res(q && q.result);
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error);
    });
};
export let fotosEsperando = new Map();   // id da visita ou do desejo -> quantas fotos esperam internet
export const contarFila = async () => {
    try {
        const todas = await naFila('readonly', st => st.getAll());
        fotosEsperando = new Map();
        todas.forEach(f => fotosEsperando.set(f.entryId, (fotosEsperando.get(f.entryId) || 0) + 1));
    } catch (err) { console.warn('Fila de fotos indisponível:', err); }
};
// guarda como bytes (o Safari antigo não guarda Blob direito)
export const guardarNaFila = async (entryId, blobs, colecao = 'avaliacoes') => {
    const itens = await Promise.all(blobs.map(async b => ({ entryId, colecao, tipo: b.type || 'image/jpeg', dados: await b.arrayBuffer() })));
    await naFila('readwrite', st => { itens.forEach(i => st.add(i)); });
};
const doDono = async (entryId) => (await naFila('readonly', st => st.getAll())).filter(f => f.entryId === entryId);
// foto que ainda espera internet, para mostrar na tela de edição
export const fotoNaFila = async (entryId) => {
    const f = (await doDono(entryId)).pop();
    return f ? new Blob([f.dados], { type: f.tipo }) : null;
};
// trocou ou removeu a foto: a que esperava não pode subir depois
export const descartarDaFila = async (entryId) => {
    const itens = await doDono(entryId);
    await naFila('readwrite', st => { itens.forEach(f => st.delete(f.key)); });
};
const aindaNaFila = async (key) => !!(await naFila('readonly', st => st.get(key)));
export let enviandoFila = false;
export const enviarFila = async () => {
    if (enviandoFila || !navigator.onLine || !estado.currentUser) return;
    enviandoFila = true;
    let enviadas = 0;
    try {
        const todas = await naFila('readonly', st => st.getAll());
        for (const f of todas) {
            if (!navigator.onLine || !estado.currentUser) break;
            const colecao = f.colecao || 'avaliacoes';   // item antigo da fila é sempre de visita
            // acabou de ser excluído e ainda pode voltar: a foto espera na fila
            if (desfazerAtual && desfazerAtual.colecao === colecao && desfazerAtual.id === f.entryId) continue;
            if (!await aindaNaFila(f.key)) continue;
            let url;
            try { url = await uploadPhotoToCloudinary(new Blob([f.dados], { type: f.tipo })); }
            catch (err) { console.warn('Envio da foto adiado:', err); break; }
            if (!await aindaNaFila(f.key)) continue;   // trocada ou removida enquanto subia
            try {
                // o desejo tem uma foto só; a visita junta várias
                await updateDoc(doc(db, colecao, f.entryId), { fotos: colecao === 'desejos' ? [url] : arrayUnion(url) });
                enviadas++;
            } catch (err) {
                // registro excluído nesse meio-tempo: a foto não tem mais onde ficar
                if (err.code !== 'not-found') { console.error('Erro ao ligar a foto ao registro:', err); break; }
            }
            await naFila('readwrite', st => st.delete(f.key));
        }
    } catch (err) {
        console.error('Erro na fila de fotos:', err);
    } finally {
        enviandoFila = false;
    }
    await contarFila();
    refreshProfile();
    if (estado.currentTab === 'desejos') renderWishlist();
    if (enviadas) toast(enviadas === 1 ? 'Foto enviada' : `${enviadas} fotos enviadas`);
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    window.addEventListener('online', () => { updateOnlineUI(); toast('Conexão de volta'); enviarFila(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') enviarFila(); });
    window.addEventListener('offline', updateOnlineUI);
}
