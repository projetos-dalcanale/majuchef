// Dar minha nota em visitas que o outro já avaliou.
import { estado } from './estado.js';
import { db, doc, updateDoc } from './firebase.js';
import { campoEu, faltaMinhaNota, notaDoCasal, notaTone, outroNome, pendentesDe, pratosDe } from './notas.js';
import { commitWrite } from './offline.js';
import { escapeHtml, formatDateShort, toast } from './util.js';

// ===================== DAR MINHA NOTA =====================
// Tela leve com só os pratos em que o outro já votou e eu não. A nota dele(a) não aparece aqui.
export const notaModal = document.getElementById('nota-modal');
export const notaBodyEl = document.getElementById('nota-body');
export const btnSaveNota = document.getElementById('btn-save-nota');
export let notaEntryId = null;
export const notaGridHtml = (rotulo) => `<div class="nota-grid" role="group" aria-label="${escapeHtml(rotulo)}">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-nota="${i + 1}" aria-pressed="false">${i + 1}</button>`).join('')}</div>`;

window.openNotaModal = (id) => {
    const en = estado.entries.find(e => e.id === id);
    if (!en || !pendentesDe(en).length) return;
    notaEntryId = id;
    const outro = outroNome();
    document.getElementById('nota-title').textContent = en.restaurante || 'Sua nota';
    document.getElementById('nota-sub').textContent = `${en.data ? formatDateShort(en.data) + ' · ' : ''}${outro} já deu a nota. A ${outro === 'Naju' ? 'dela' : 'dele'} aparece depois da sua.`;
    notaBodyEl.innerHTML = pratosDe(en).map((p, i) => faltaMinhaNota(p) ? `
        <div class="nota-item" data-i="${i}">
            <p class="nota-item-nome">${escapeHtml(p.nome) || 'Prato'}</p>
            ${notaGridHtml('Sua nota para ' + (p.nome || 'o prato'))}
        </div>` : '').join('');
    btnSaveNota.disabled = false;
    notaModal.classList.remove('hidden');
    notaModal.classList.add('flex');
    notaBodyEl.scrollTop = 0;
};
window.closeNotaModal = () => {
    notaModal.classList.add('hidden');
    notaModal.classList.remove('flex');
    notaEntryId = null;
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    notaBodyEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-nota]');
        if (!b) return;
        const item = b.closest('.nota-item');
        item.dataset.v = item.dataset.v === b.dataset.nota ? '' : b.dataset.nota;
        item.querySelectorAll('[data-nota]').forEach(x => {
            const on = x.dataset.nota === item.dataset.v;
            x.className = on ? `on ${notaTone(x.dataset.nota)}` : '';
            x.setAttribute('aria-pressed', String(on));
        });
    });
    btnSaveNota.addEventListener('click', async () => {
        const id = notaEntryId;
        const en = estado.entries.find(e => e.id === id);
        const escolhidas = [...notaBodyEl.querySelectorAll('.nota-item')].filter(it => it.dataset.v);
        if (!en) { window.closeNotaModal(); return; }
        if (!escolhidas.length) { toast('Toque numa nota primeiro'); return; }
        // parte sempre dos dados mais novos, para não desfazer o que o outro mudou
        const pratos = pratosDe(en).map(p => ({ ...p }));
        escolhidas.forEach(it => {
            const p = pratos[+it.dataset.i];
            if (!p || p[campoEu()]) return;
            p[campoEu()] = it.dataset.v;
            p.nota = notaDoCasal(p.notaMatheus, p.notaNaju);
        });
        btnSaveNota.disabled = true;
        try {
            await commitWrite(updateDoc(doc(db, "avaliacoes", id), { pratos, editadoPorEmail: estado.currentUser.email }));
            window.closeNotaModal();
            toast(escolhidas.length > 1 ? 'Notas salvas' : 'Nota salva');
        } catch (err) {
            console.error('Erro ao salvar a nota:', err);
            toast('Não foi possível salvar a nota');
        } finally {
            btnSaveNota.disabled = false;
        }
    });
    // Registrar uma nova visita a partir do perfil já preenche restaurante e tipo
    document.getElementById('btn-profile-add-visit').addEventListener('click', () => {
        const name = estado.profileRestaurantName;
        const tipo = estado.profileRestaurantTipo;
        window.openAddModal({ restaurante: name, tipo });
    });
}
