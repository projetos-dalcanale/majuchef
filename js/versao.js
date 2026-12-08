// Aviso de versão nova do app.
import { undoBar } from './desfazer.js';

// ===================== AVISO DE VERSÃO NOVA =====================
// Ao abrir o app a página já vem da rede, mas o app que fica aberto em segundo plano
// não. Ao voltar para ele (no máximo a cada 10 min), compara o número de versão da
// página com o do servidor e oferece "Atualizar". Nunca recarrega sozinho.
export const VERSAO = document.querySelector('meta[name="majuchef-versao"]')?.content || '';
export const versaoBar = document.getElementById('versao-bar');
export const VERSAO_INTERVALO = 10 * 60 * 1000;
export let versaoNova = false, versaoConferida = 0, conferindoVersao = false;
export function mostrarBarraVersao() {   // function: é chamada pela barra Desfazer, definida antes
    versaoBar.classList.toggle('hidden', !versaoNova || !undoBar.classList.contains('hidden'));
}
export const conferirVersao = async () => {
    if (!VERSAO || versaoNova || conferindoVersao || !navigator.onLine || document.visibilityState !== 'visible') return;
    if (Date.now() - versaoConferida < VERSAO_INTERVALO) return;
    conferindoVersao = true;
    versaoConferida = Date.now();
    try {
        const resp = await fetch(`./?versao=${Date.now()}`, { cache: 'no-store' });
        if (!resp.ok) return;
        const m = (await resp.text()).match(/<meta name="majuchef-versao" content="([^"]+)"/);
        if (m && m[1] !== VERSAO) { versaoNova = true; mostrarBarraVersao(); }
    } catch (err) {
        // sem internet ou servidor fora do ar: tenta de novo na próxima volta ao app
    } finally {
        conferindoVersao = false;
    }
};
// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    document.getElementById('btn-atualizar').addEventListener('click', () => location.reload());
    document.addEventListener('visibilitychange', conferirVersao);
    window.addEventListener('online', conferirVersao);
    conferirVersao();   // ao abrir: cobre o caso de a página ter vindo da cópia offline
}
