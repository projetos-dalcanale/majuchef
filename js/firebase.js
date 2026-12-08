// Firebase: configuração, login (auth) e banco (Firestore com cópia offline). Único arquivo com as URLs do Firebase.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, arrayUnion } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// =====================================================================
// Config do projeto Firebase (Project settings -> General -> Your apps).
// =====================================================================
export const firebaseConfig = {
    apiKey: "AIzaSyAWGSmq8bRVkHdutBp3ZHMZ3kdtmUoSxtU",
    authDomain: "majuchef-4aceb.firebaseapp.com",
    projectId: "majuchef-4aceb",
    messagingSenderId: "781792760507",
    appId: "1:781792760507:web:4c60a017a2ec50a2438f9e"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Cache offline: o Firestore guarda uma cópia dos dados no aparelho, então o app abre
// e mostra os registros mesmo sem internet (e sincroniza quando a conexão voltar).
export let db;
try {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
} catch (err) {
    console.warn('Cache offline indisponível, usando modo normal:', err);
    db = getFirestore(app);
}

export { signInWithEmailAndPassword, onAuthStateChanged, signOut, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, arrayUnion };
