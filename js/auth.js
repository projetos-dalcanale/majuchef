// Login, saída e início do app depois de entrar.
import { avisoBackupEl } from './backup.js';
import { loadWishlist } from './desejos.js';
import { esconderDesfazer } from './desfazer.js';
import { aoEntrar as errosAoEntrar, aoSair as errosAoSair } from './erros.js';
import { appDiv, cardsList, emptyState, filterChipsEl, greetingText, loginScreen, notaFilterChipsEl, pageTitle, permissionError, searchInput, sortRow, sortSelect, tabDesejos, tabVisitados, wishlistEmptyState, wishlistListEl, wishlistPermissionError } from './elementos.js';
import { estado, justFavorited, seenCardIds } from './estado.js';
import { auth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from './firebase.js';
import { loadEntries, notaPendenteEl, syncSortLabel, updateFavoritosToggleUI } from './lista.js';
import { clearDraft } from './registro.js';
import { updateGreeting } from './tela.js';

// Liga eventos e faz o que antes rodava solto no carregamento (chamado pelo main.js).
export function iniciar() {
    // ===================== AUTENTICAÇÃO =====================
    onAuthStateChanged(auth, (user) => {
        if (user) {
            estado.currentUser = user;
            loginScreen.classList.add('hidden');
            appDiv.classList.remove('hidden');
            updateGreeting(user.email);
            loadEntries();
            loadWishlist();
            errosAoEntrar();
        } else {
            estado.currentUser = null;
            errosAoSair();
            if (estado.unsubscribeSnapshot) { estado.unsubscribeSnapshot(); estado.unsubscribeSnapshot = null; }
            if (estado.unsubscribeWishlistSnapshot) { estado.unsubscribeWishlistSnapshot(); estado.unsubscribeWishlistSnapshot = null; }
            // SEGURANÇA: limpa os dados e o estado da sessão anterior ao deslogar,
            // para não deixar nenhum registro visível no DOM (nem por um instante)
            // caso outra pessoa use o mesmo aparelho/navegador depois.
            estado.entries = [];
            estado.wishlist = [];
            estado.entriesLoaded = false;
            estado.wishlistLoaded = false;
            seenCardIds.clear();
            justFavorited.clear();
            estado.searchTerm = '';
            estado.filterTipo = '';
            estado.filterNota = '';
            estado.filterFavoritos = false;
            estado.sortBy = 'recentes';
            searchInput.value = '';
            sortSelect.value = 'recentes';
            syncSortLabel();
            updateFavoritosToggleUI();
            cardsList.innerHTML = '';
            wishlistListEl.innerHTML = '';
            filterChipsEl.innerHTML = '';
            filterChipsEl.classList.add('hidden');
            filterChipsEl.classList.remove('flex');
            notaFilterChipsEl.innerHTML = '';
            notaFilterChipsEl.classList.add('hidden');
            notaFilterChipsEl.classList.remove('flex');
            emptyState.classList.add('hidden');
            permissionError.classList.add('hidden');
            wishlistEmptyState.classList.add('hidden');
            wishlistPermissionError.classList.add('hidden');
            greetingText.textContent = '';
            document.getElementById('menu-name').textContent = '';
            document.getElementById('menu-email').textContent = '';
            estado.currentTab = 'visitados';
            tabVisitados.classList.add('active');
            tabDesejos.classList.remove('active');
            pageTitle.textContent = 'Visitados';
            sortRow.classList.remove('hidden');
            cardsList.classList.remove('hidden');
            wishlistListEl.classList.add('hidden');
            notaPendenteEl.classList.add('hidden');
            avisoBackupEl.classList.add('hidden');
            esconderDesfazer();
            window.closeMenuModal();
            loginScreen.classList.remove('hidden');
            appDiv.classList.add('hidden');
        }
    });
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('auth-email').value;
        const password = document.getElementById('auth-password').value;
        const errorDiv = document.getElementById('auth-error');

        try {
            await signInWithEmailAndPassword(auth, email, password);
            errorDiv.classList.add('hidden');
        } catch (error) {
            // SEGURANÇA: contas não são criadas automaticamente por aqui. As duas
            // contas precisam já existir, criadas manualmente no Firebase Console
            // (Authentication -> Users -> Add user).
            errorDiv.innerText = 'E-mail ou senha incorretos.';
            errorDiv.classList.remove('hidden');
        }
    });
    document.getElementById('btn-logout').addEventListener('click', () => { clearDraft(); signOut(auth); });
}
