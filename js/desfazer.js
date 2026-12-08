// Barra "Desfazer" depois de excluir.
import { tell } from './dialogo.js';
import { db, doc, setDoc } from './firebase.js';
import { commitWrite, enviarFila } from './offline.js';
import { toast, toastEl } from './util.js';
import { mostrarBarraVersao, versaoBar } from './versao.js';

// ===================== DESFAZER EXCLUSÃO =====================
// Excluir não pergunta: apaga na hora e oferece "Desfazer" por 8 s. Desfazer grava de
// volta o mesmo documento (mesmo código, todos os campos). Só a última exclusão volta.
export const DESFAZER_MS = 8000;
export const undoBar = document.getElementById('undo-bar');
export let desfazerAtual = null;   // { colecao, id, dados, sucesso, timer }
export const esconderDesfazer = () => {
    if (desfazerAtual) clearTimeout(desfazerAtual.timer);
    desfazerAtual = null;
    undoBar.classList.add('hidden');
    mostrarBarraVersao();
};
export const mostrarDesfazer = (texto, colecao, id, dados, sucesso) => {
    if (desfazerAtual) clearTimeout(desfazerAtual.timer);
    toastEl.classList.remove('show');
    undoBar.querySelector('.undo-txt').textContent = texto;
    undoBar.classList.remove('hidden');
    versaoBar.classList.add('hidden');
    desfazerAtual = { colecao, id, dados, sucesso, timer: setTimeout(esconderDesfazer, DESFAZER_MS) };
};
// cópia do documento sem o id (que é o nome do documento, não um campo)
export const copiaDoc = (o) => { const { id, ...resto } = JSON.parse(JSON.stringify(o)); return resto; };
// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    document.getElementById('btn-undo').addEventListener('click', async () => {
        const d = desfazerAtual;
        if (!d) return;
        esconderDesfazer();
        try {
            await commitWrite(setDoc(doc(db, d.colecao, d.id), d.dados));
            toast(d.sucesso);
            enviarFila();   // fotos que esperavam o Desfazer
        } catch (err) {
            console.error('Erro ao desfazer:', err);
            tell('Não deu para desfazer', 'Confira a internet e tente de novo.');
        }
    });
}
