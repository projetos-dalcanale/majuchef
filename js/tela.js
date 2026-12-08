// Saudação, tema claro/escuro, telas que sobem de baixo (fechar, voltar, arrastar) e menu.
import { btnThemeToggle, greetingText, themeToggleIcon, themeToggleLabel } from './elementos.js';
import { getFirstName } from './util.js';

export const GREETINGS = [
    'O que vamos comer hoje?',
    'Bora registrar o próximo lugar?',
    'Com fome de quê hoje?'
];
export const updateGreeting = (email) => {
    const nome = getFirstName(email);
    const frase = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    greetingText.textContent = `Oi, ${nome}! ${frase}`;
    document.getElementById('avatar-initial').textContent = nome[0];
    document.getElementById('menu-initial').textContent = nome[0];
    document.getElementById('menu-name').textContent = nome;
    document.getElementById('menu-email').textContent = email || '';
};

// ===================== TEMA CLARO/ESCURO =====================
export const applyThemeIcon = () => {
    const isDark = document.documentElement.classList.contains('dark');
    themeToggleIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
    themeToggleLabel.textContent = isDark ? 'Modo claro' : 'Modo escuro';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#1c1917' : '#fdf1f4');
};
// A tela aberta que está por cima de todas (ou undefined)
export const topSheet = () => [...document.querySelectorAll('[data-close]:not(.hidden)')]
    .sort((a, b) => getComputedStyle(a).zIndex - getComputedStyle(b).zIndex).pop();
export const closeSheet = (root) => { if (root && typeof window[root.dataset.close] === 'function') window[root.dataset.close](); };
// Botão "voltar": enquanto houver tela aberta existe UMA entrada extra no histórico.
// Voltar fecha a tela de cima; sem nenhuma aberta, a entrada é retirada.
export let guard = !!(history.state && history.state.mjSheet);
export let popping = false;   // history.back() nosso ainda a caminho
export const syncHistory = () => {
    if (popping) return;
    const open = !!topSheet();
    if (open && !guard) { history.pushState({ mjSheet: true }, ''); guard = true; }
    else if (!open && guard) { guard = false; popping = true; history.back(); }
};
export const sheetObserver = new MutationObserver(syncHistory);
// Arrastar para baixo pela barrinha ou pelo título
export let drag = null;
export const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { sheet, dy } = drag;
    drag = null;
    sheet.style.transition = 'transform .2s';
    sheet.style.transform = '';
    if (e.type === 'pointerup' && dy > 100) closeSheet(sheet.parentElement);
};
export const menuModal = document.getElementById('menu-modal');
window.openMenuModal = () => { menuModal.classList.remove('hidden'); menuModal.classList.add('flex'); };
window.closeMenuModal = () => { menuModal.classList.add('hidden'); menuModal.classList.remove('flex'); };
// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    applyThemeIcon();
    btnThemeToggle.addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('majuchef-theme', isDark ? 'dark' : 'light'); } catch (e) {}
        applyThemeIcon();
    });
    // ===================== SHEETS: fechar por fora, Esc e menu =====================
    document.addEventListener('click', (e) => {
        const root = e.target.closest('[data-close]');
        if (root && e.target === root && typeof window[root.dataset.close] === 'function') window[root.dataset.close]();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(topSheet()); });
    window.addEventListener('popstate', () => {
        if (popping) popping = false;
        else { guard = false; closeSheet(topSheet()); }
        syncHistory();
    });
    document.querySelectorAll('[data-close]').forEach(el => sheetObserver.observe(el, { attributes: true, attributeFilter: ['class'] }));
    syncHistory();
    document.addEventListener('pointerdown', (e) => {
        const zona = e.target.closest('.sheet-grabber, .sheet-head, .menu-user');
        if (!zona || e.target.closest('button, label, input, a') || e.button > 0) return;
        drag = { sheet: zona.closest('.sheet'), id: e.pointerId, y: e.clientY, dy: 0 };
    });
    document.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        drag.dy = Math.max(0, e.clientY - drag.y);
        drag.sheet.style.transition = 'none';
        drag.sheet.style.transform = `translateY(${drag.dy}px)`;
    });
    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);
    document.getElementById('btn-menu').addEventListener('click', window.openMenuModal);
    // Qualquer ação do menu (menos o tema) fecha o menu; a própria ação roda no listener do botão.
    menuModal.addEventListener('click', (e) => {
        const item = e.target.closest('.menu-item');
        if (item && !item.hasAttribute('data-keep-open')) window.closeMenuModal();
    });
}
