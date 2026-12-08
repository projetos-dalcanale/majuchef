// Estado compartilhado do app: variáveis lidas e alteradas por várias áreas.
export const estado = {
    currentUser: null,
    entries: [],
    searchTerm: '',
    filterTipo: '', // tipo de comida selecionado no filtro ('' = todos)
    filterNota: '', // faixa de nota selecionada no filtro: '' | 'ruim' | 'medio' | 'bom'
    filterFavoritos: false, // true = mostrar só os registros marcados como favorito
    sortBy: 'recentes', // critério de ordenação da lista
    draftId: null, // id do registro sendo criado/editado no modal
    isEditing: false,
    modalFotos: [], // fotos do registro no modal: {url} já salva no Cloudinary, ou {file, previewUrl} nova (ainda não enviada)
    profileRestaurantName: '', // nome do restaurante aberto no perfil/histórico
    profileRestaurantTipo: '',
    profileVisits: [], // visitas mostradas no momento no modal de perfil/histórico (pra achar as fotos ao clicar numa miniatura)
    currentTab: 'visitados', // 'visitados' | 'desejos'
    wishlist: [], // registros da coleção "desejos" (lista de restaurantes a visitar)
    draftWishId: null, // id do item de desejo sendo criado/editado no modal
    isEditingWish: false,
    pendingWishId: null, // desejo que só sai da lista quando a visita for realmente salva
    unsubscribeWishlistSnapshot: null,
    unsubscribeSnapshot: null,
    entriesLoaded: false, // false até chegar a primeira resposta do Firestore (mostra o esqueleto)
    wishlistLoaded: false,
    autofill: {}, // campos preenchidos sozinhos: { id: valor }
};

export const seenCardIds = new Set();   // cards que já apareceram (só os novos ganham animação de entrada)
export const justFavorited = new Set(); // cards que acabaram de ser favoritados (coração "pulsa")
