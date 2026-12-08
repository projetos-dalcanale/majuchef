// Backup: exportar/importar JSON e lembrete de backup.
import { ask, tell } from './dialogo.js';
import { btnExport, btnImport, importFileInput } from './elementos.js';
import { estado } from './estado.js';
import { db, doc, setDoc } from './firebase.js';
import { diasDesde } from './resumo.js';
import { toast, todayLocal } from './util.js';

// ===================== LEMBRETE DE BACKUP =====================
// Guardado só neste celular (localStorage): data do último backup e do último "Agora não".
export const BACKUP_ULTIMO = 'majuchef-ultimo-backup', BACKUP_ADIADO = 'majuchef-backup-adiado';
export const lerLocal = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
export const gravarLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem espaço: ignora */ } };
export const avisoBackupEl = document.getElementById('aviso-backup');
export const atualizarAvisoBackup = () => {
    const ultimo = lerLocal(BACKUP_ULTIMO), adiado = lerLocal(BACKUP_ADIADO);
    const diasUltimo = ultimo ? diasDesde(ultimo) : null;
    const mostrar = estado.entriesLoaded && estado.entries.length > 0 && estado.currentTab === 'visitados'
        && !(adiado && diasDesde(adiado) < 7)
        && (diasUltimo === null || diasUltimo >= 30);
    avisoBackupEl.classList.toggle('hidden', !mostrar);
    if (!mostrar) return;
    avisoBackupEl.querySelector('.aviso-backup-txt span').textContent = diasUltimo === null
        ? 'Vocês ainda não fizeram backup neste celular.'
        : `Faz ${diasUltimo} dias do último backup.`;
};
// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    // Exporta todos os registros (visitados + lista de desejos) como um
    // arquivo .json, pra servir de backup independente do Firebase.
    btnExport.addEventListener('click', () => {
        if (!estado.entries.length && !estado.wishlist.length) { tell('Nada para exportar ainda', 'Registrem uma visita ou um lugar na lista primeiro.'); return; }
        const backup = {
            exportadoEm: new Date().toISOString(),
            totalRegistros: estado.entries.length,
            registros: estado.entries,
            desejos: estado.wishlist
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `majuchef-backup-${todayLocal()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        gravarLocal(BACKUP_ULTIMO, todayLocal());
        atualizarAvisoBackup();
        toast('Backup exportado');
    });
    // Importa um arquivo .json exportado pelo próprio MajuChef, restaurando
    // os registros no Firestore (mesmo id = sobrescreve o que já existir).
    btnImport.addEventListener('click', () => {
        if (!navigator.onLine) { tell('Sem internet', 'Conecte-se para importar um backup.'); return; }
        importFileInput.click();
    });
    importFileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        e.target.value = ''; // permite selecionar o mesmo arquivo de novo depois
        if (!file) return;

        try {
            const text = await file.text();
            const backup = JSON.parse(text);
            const registros = Array.isArray(backup.registros) ? backup.registros : [];
            const desejosBackup = Array.isArray(backup.desejos) ? backup.desejos : [];

            if (!registros.length && !desejosBackup.length) {
                tell('Arquivo não reconhecido', 'Esse arquivo não parece ser um backup do MajuChef.');
                return;
            }
            const total = registros.length + desejosBackup.length;
            if (!(await ask({ title: 'Importar backup?', message: `Vão entrar ${total} ${total === 1 ? 'item' : 'itens'}. Os que já existirem no app com o mesmo código são substituídos.`, ok: 'Importar' }))) return;

            for (const r of registros) {
                if (!r || !r.id) continue;
                const { id, ...rest } = r;
                await setDoc(doc(db, "avaliacoes", id), rest);
            }
            for (const w of desejosBackup) {
                if (!w || !w.id) continue;
                const { id, ...rest } = w;
                await setDoc(doc(db, "desejos", id), rest);
            }
            toast('Backup importado com sucesso');
        } catch (err) {
            console.error('Erro ao importar backup:', err);
            tell('Não deu para importar', 'Confira se o arquivo é um backup exportado pelo MajuChef e se a internet está funcionando.');
        }
    });
    document.getElementById('btn-backup-agora').addEventListener('click', () => btnExport.click());
    document.getElementById('btn-backup-depois').addEventListener('click', () => {
        gravarLocal(BACKUP_ADIADO, todayLocal());
        atualizarAvisoBackup();
    });
}
