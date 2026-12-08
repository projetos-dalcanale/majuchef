// Janela de aviso do app: ask() e tell() (nunca usar alert/confirm).
// ===================== JANELA DE AVISO =====================
// No lugar do alert/confirm do navegador. ask() devolve true (OK) ou false (Cancelar,
// voltar, Esc ou toque fora). Pedidos seguidos esperam um o outro.
export const dialogEl = document.getElementById('app-dialog');
export const dialogOk = dialogEl.querySelector('[data-answer="ok"]');
export const dialogCancel = dialogEl.querySelector('[data-answer="cancel"]');
export let dialogResolve = null;
export let dialogFila = Promise.resolve();
export let dialogFoco = null;
export const fecharDialogo = (resposta) => {
    if (!dialogResolve) return;
    const resolve = dialogResolve;
    dialogResolve = null;
    dialogEl.classList.add('hidden');
    dialogEl.classList.remove('flex');
    if (dialogFoco && document.contains(dialogFoco)) dialogFoco.focus({ preventScroll: true });
    resolve(resposta);
};
window.closeAppDialog = () => fecharDialogo(false);
// { title, message, ok, cancel (false = só OK), danger }
export const ask = (o) => (dialogFila = dialogFila.then(() => new Promise((resolve) => {
    dialogFoco = document.activeElement;
    document.getElementById('app-dialog-title').textContent = o.title || '';
    document.getElementById('app-dialog-msg').textContent = o.message || '';
    dialogOk.textContent = o.ok || 'OK';
    dialogOk.className = `btn ${o.danger ? 'btn-danger' : 'btn-primary'}`;
    dialogCancel.textContent = o.cancel || 'Cancelar';
    dialogCancel.classList.toggle('hidden', o.cancel === false);
    dialogResolve = resolve;
    dialogEl.classList.remove('hidden');
    dialogEl.classList.add('flex');
    (o.danger && o.cancel !== false ? dialogCancel : dialogOk).focus({ preventScroll: true });
})));
export const tell = (title, message) => ask({ title, message, cancel: false });

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    dialogEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-answer]');
        if (b) fecharDialogo(b.dataset.answer === 'ok');
    });
}
