// Ponto de entrada: liga as áreas na ordem do app e registra o service worker.
import { iniciar as iniciarErros } from './erros.js';
import { iniciar as iniciarOffline } from './offline.js';
import { iniciar as iniciarDialogo } from './dialogo.js';
import { iniciar as iniciarVersao } from './versao.js';
import { iniciar as iniciarDesfazer } from './desfazer.js';
import { iniciar as iniciarTela } from './tela.js';
import { iniciar as iniciarLista } from './lista.js';
import { iniciar as iniciarCompartilhar } from './compartilhar.js';
import { iniciar as iniciarBackup } from './backup.js';
import { iniciar as iniciarFiltros } from './filtros.js';
import { iniciar as iniciarAuth } from './auth.js';
import { iniciar as iniciarPerfil } from './perfil.js';
import { iniciar as iniciarMinhaNota } from './minha-nota.js';
import { iniciar as iniciarDesejos } from './desejos.js';
import { iniciar as iniciarRoleta } from './roleta.js';
import { iniciar as iniciarResumo } from './resumo.js';
import { iniciar as iniciarAlbum } from './album.js';
import { iniciar as iniciarRegistroCampos } from './registro-campos.js';
import { iniciar as iniciarVisualizador } from './visualizador.js';
import { iniciar as iniciarRegistroLugar } from './registro-lugar.js';
import { iniciar as iniciarRegistro } from './registro.js';
import { iniciar as iniciarMapa } from './mapa.js';
import { updateOnlineUI } from './offline.js';
import './firebase.js';
import './fotos.js';
import './estado.js';
import './util.js';
import './notas.js';
import './valor-local.js';
import './elementos.js';

iniciarErros();   // primeiro: a partir daqui, erros são guardados
iniciarOffline();
iniciarDialogo();
iniciarVersao();
iniciarDesfazer();
iniciarTela();
iniciarLista();
iniciarCompartilhar();
iniciarBackup();
iniciarFiltros();
iniciarAuth();
iniciarPerfil();
iniciarMinhaNota();
iniciarDesejos();
iniciarRoleta();
iniciarResumo();
iniciarAlbum();
iniciarRegistroCampos();
iniciarVisualizador();
iniciarRegistroLugar();
iniciarRegistro();
iniciarMapa();

// ===================== APP INSTALÁVEL / OFFLINE =====================
updateOnlineUI();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const registerSW = () => navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker não registrado:', err));
    if (document.readyState === 'complete') registerSW(); else window.addEventListener('load', registerSW);
}

