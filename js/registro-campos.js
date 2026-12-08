// Tela de registro: texto colado, linhas de pratos e fotos.
import { estado } from './estado.js';
import { IMG_THUMB, cld, reduzirFoto } from './fotos.js';
import { notaGridHtml } from './minha-nota.js';
import { campoEu, campoOutro, daNaju, notaDoCasal, notaTone, outroNome, temNotaSeparada } from './notas.js';
import { onPlaceChange, renderDishSuggestions } from './registro-lugar.js';
import { TIPOS_COMIDA, escapeHtml, toast } from './util.js';

// ===================== PARSER DE TEXTO (sem IA, baseado em padrão fixo) ====
export const parseText = (text) => {
    const lines = text.split('\n');
    const result = { restaurante: '', tipo: '', data: '', obs: '', pratos: [], tags: [] };
    let obsStarted = false;
    const obsLines = [];

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (obsStarted) { obsLines.push(rawLine); continue; }

        if (/^restaurante\s*:/i.test(line)) {
            result.restaurante = line.replace(/^restaurante\s*:/i, '').trim();
        } else if (/^tipo\s*:/i.test(line)) {
            const raw = line.replace(/^tipo\s*:/i, '').trim();
            const match = TIPOS_COMIDA.find(t => t.toLowerCase() === raw.toLowerCase());
            result.tipo = match || '';
        } else if (/^data\s*:/i.test(line)) {
            const raw = line.replace(/^data\s*:/i, '').trim();
            const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
            if (m) {
                let [, d, mo, y] = m;
                if (y.length === 2) y = '20' + y;
                result.data = `${y.padStart(4, '0')}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
            } else if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
                result.data = raw;
            }
        } else if (/^prato\s*:/i.test(line)) {
            const raw = line.replace(/^prato\s*:/i, '').trim();
            const idx = raw.lastIndexOf(' - ');
            if (idx >= 0) {
                result.pratos.push({ nome: raw.slice(0, idx).trim(), nota: raw.slice(idx + 3).trim() });
            } else {
                result.pratos.push({ nome: raw, nota: '' });
            }
        } else if (/^tags?\s*:/i.test(line)) {
            const raw = line.replace(/^tags?\s*:/i, '').trim();
            result.tags = raw.split(',').map(t => t.trim()).filter(Boolean);
        } else if (/^obs\s*:/i.test(line)) {
            obsStarted = true;
            obsLines.push(line.replace(/^obs\s*:/i, '').trim());
        }
    }
    result.obs = obsLines.join('\n').trim();
    return result;
};

export const pasteDetails = document.getElementById('paste-details');

// ===================== LINHAS DE PRATOS (dinâmicas) =====================
export const pratosList = document.getElementById('pratos-list');

export const notaValida = (v) => /^([1-9]|10)$/.test(v);

// Liga uma fileira 1-10 a um campo escondido (tocar de novo no mesmo número desmarca)
export const ligarNotaGrid = (grid, hidden) => {
    const paint = () => grid.querySelectorAll('[data-nota]').forEach(b => {
        const on = b.dataset.nota === hidden.value;
        b.className = on ? `on ${notaTone(hidden.value)}` : '';
        b.setAttribute('aria-pressed', String(on));
    });
    paint();
    grid.addEventListener('click', (e) => {
        const b = e.target.closest('[data-nota]');
        if (!b) return;
        hidden.value = hidden.value === b.dataset.nota ? '' : b.dataset.nota;
        paint();
    });
};
export const notaHint = (v) => v && !notaValida(v) ? `<p class="hint">Nota salva: ${escapeHtml(v)}. Toque num número para trocar.</p>` : '';

// p = prato no formato salvo. keep = true (edição e rascunho) preserva tudo, até notas antigas fora de 1-10.
// .prato-nota é a sua nota (ou a "dos dois", no prato antigo); .prato-nota-outro é a da outra pessoa.
export const addPratoRow = (p = {}, keep = false) => {
    const limpa = (v) => { const s = String(v ?? '').trim(); return keep || notaValida(s) ? s : ''; };
    const legado = !!(keep && String(p.nota ?? '').trim() && !temNotaSeparada(p));
    const outro = outroNome();
    const minha = legado ? limpa(p.nota) : limpa(keep ? p[campoEu()] : (p[campoEu()] ?? p.nota));
    const outra = legado || !keep ? '' : limpa(p[campoOutro()]);
    const trancada = !!(outra && !minha);   // o outro votou e você não: a nota dele(a) fica escondida

    const row = document.createElement('div');
    row.className = 'prato-row';
    if (legado) row.dataset.legado = '1';
    row.innerHTML = `
        <div class="prato-head">
            <input type="text" class="input prato-nome" placeholder="Nome do prato" maxlength="150" autocomplete="off" enterkeyhint="next" aria-label="Nome do prato">
            <button type="button" class="icon-btn prato-remove" aria-label="Remover prato"><i class="fas fa-trash"></i></button>
        </div>
        <p class="nota-label">${legado ? 'Nota dos dois' : 'Sua nota'}</p>
        ${notaGridHtml(legado ? 'Nota dos dois' : 'Sua nota').replace('nota-grid', 'nota-grid nota-eu')}
        <input type="hidden" class="prato-nota">
        ${notaHint(minha)}
        ${legado ? '' : `<input type="hidden" class="prato-nota-outro">
        <div class="nota-outro">${trancada
            ? `<p class="nota-trancada"><i class="fas fa-lock"></i>${outro} já deu a nota</p>`
            : outra ? '' : `<button type="button" class="link-btn prato-outro-btn"><i class="fas fa-plus"></i>nota ${daNaju(outro)}</button>`}</div>`}`;
    row.querySelector('.prato-nome').value = p.nome || '';
    const hidden = row.querySelector('.prato-nota');
    hidden.value = minha;
    ligarNotaGrid(row.querySelector('.nota-eu'), hidden);

    if (!legado) {
        const hiddenOutro = row.querySelector('.prato-nota-outro');
        hiddenOutro.value = outra;
        const box = row.querySelector('.nota-outro');
        const abrirOutro = () => {
            box.innerHTML = `<p class="nota-label">Nota ${daNaju(outro)}</p>${notaGridHtml('Nota ' + daNaju(outro))}${notaHint(outra)}`;
            ligarNotaGrid(box.querySelector('.nota-grid'), hiddenOutro);
        };
        if (outra && !trancada) abrirOutro();
        const link = row.querySelector('.prato-outro-btn');
        if (link) link.addEventListener('click', abrirOutro);
    }
    row.querySelector('.prato-remove').addEventListener('click', () => { row.remove(); renderDishSuggestions(); });
    // Enter no nome do prato pula para o próximo
    row.querySelector('.prato-nome').addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        (row.nextElementSibling || addPratoRow()).querySelector('.prato-nome').focus();
    });
    pratosList.appendChild(row);
    return row;
};

export const renderPratosRows = (pratos, keep = false) => {
    pratosList.innerHTML = '';
    (pratos.length ? pratos : [{ nome: '', nota: '' }]).forEach(p => addPratoRow(p, keep));
};

// Lê uma fileira no formato salvo: { nome, notaMatheus?, notaNaju?, nota } (nota = média do casal)
export const lerPrato = (row) => {
    const nome = row.querySelector('.prato-nome').value;
    const minha = row.querySelector('.prato-nota').value;
    if (row.dataset.legado) return { nome, nota: minha };
    const outra = row.querySelector('.prato-nota-outro')?.value || '';
    const p = { nome };
    if (minha) p[campoEu()] = minha;
    if (outra) p[campoOutro()] = outra;
    p.nota = notaDoCasal(minha, outra) || minha || outra;
    return p;
};

// ===================== FOTOS DO REGISTRO =====================
export const fotosPreviewEl = document.getElementById('fotos-preview');
export const fotosInputEl = document.getElementById('f-fotos-input');

export const renderFotosPreview = () => {
    fotosPreviewEl.innerHTML = estado.modalFotos.map((f, i) => `
        <div class="photo-tile">
            <img src="${escapeHtml(f.previewUrl || cld(f.url, IMG_THUMB))}" alt="" ${f.url ? `data-orig="${escapeHtml(f.url)}" onerror="if(this.dataset.orig&&this.getAttribute('src')!==this.dataset.orig){this.src=this.dataset.orig}"` : ''}>
            <button type="button" class="foto-remove-btn" data-idx="${i}" aria-label="Remover foto"><i class="fas fa-xmark"></i></button>
        </div>
    `).join('');
};

export const clearModalFotos = () => {
    estado.modalFotos.forEach(f => { if (f.previewUrl) URL.revokeObjectURL(f.previewUrl); });
    estado.modalFotos = [];
};

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    document.getElementById('btn-parse').addEventListener('click', () => {
        const text = document.getElementById('paste-text').value;
        if (!text.trim()) return;
        const parsed = parseText(text);
        document.getElementById('f-restaurante').value = parsed.restaurante;
        document.getElementById('f-tipo').value = parsed.tipo || '';
        if (parsed.data) document.getElementById('f-data').value = parsed.data;
        document.getElementById('f-tags').value = (parsed.tags || []).join(', ');
        document.getElementById('f-obs').value = parsed.obs;
        renderPratosRows(parsed.pratos.length ? parsed.pratos : [{ nome: '', nota: '' }]);
        pasteDetails.open = false;
        onPlaceChange();
        toast('Campos preenchidos');
    });
    document.getElementById('btn-add-prato').addEventListener('click', () => addPratoRow().querySelector('.prato-nome').focus());
    fotosPreviewEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.foto-remove-btn');
        if (!btn) return;
        const idx = parseInt(btn.dataset.idx, 10);
        const [removed] = estado.modalFotos.splice(idx, 1);
        if (removed && removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
        renderFotosPreview();
    });
    document.getElementById('btn-add-foto').addEventListener('click', () => fotosInputEl.click());
    fotosInputEl.addEventListener('change', (e) => {
        Array.from(e.target.files || []).forEach(file => {
            estado.modalFotos.push({ file, previewUrl: URL.createObjectURL(file), reduzida: reduzirFoto(file) });
        });
        e.target.value = ''; // permite escolher o mesmo arquivo de novo depois
        renderFotosPreview();
    });
}
