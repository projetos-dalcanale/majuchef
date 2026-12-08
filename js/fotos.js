// Fotos no Cloudinary: envio, redução no celular e endereços de miniatura/capa.
import { escapeHtml } from './util.js';

// =====================================================================
// Cloudinary: guarda as fotos dos registros fora do Firestore, sem
// precisar do plano pago (Blaze) do Firebase. Conta gratuita.
// =====================================================================
export const CLOUDINARY_CLOUD_NAME = "zjhb8rik";
export const CLOUDINARY_UPLOAD_PRESET = "majuchef";

export const uploadPhotoToCloudinary = async (file) => {
    const formData = new FormData();
    formData.append('file', file, file.name || 'foto.jpg');
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
        method: 'POST',
        body: formData,
        // sinal ruim: desiste depois de 1 minuto e a foto vai para a fila
        signal: AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined
    });
    if (!res.ok) throw new Error('Falha no upload da foto para o Cloudinary');
    const json = await res.json();
    return json.secure_url;
};

// Reduz a foto no próprio celular antes de enviar: o lado maior fica com 1600px (o mesmo
// tamanho da tela cheia) e o arquivo cai de vários MB para algumas centenas de KB.
// Se o navegador não conseguir abrir o formato, segue a original.
export const FOTO_MAX = 1600;
export const FOTO_QUALIDADE = 0.82;
export const reduzirFoto = async (file) => {
    try {
        const bmp = await createImageBitmap(file);
        const k = Math.min(1, FOTO_MAX / Math.max(bmp.width, bmp.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bmp.width * k);
        canvas.height = Math.round(bmp.height * k);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';   // PNG transparente não fica com fundo preto
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
        if (bmp.close) bmp.close();
        const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', FOTO_QUALIDADE));
        return blob && blob.size < file.size ? blob : file;
    } catch (err) {
        console.warn('Foto enviada sem reduzir:', err);
        return file;
    }
};

// ===================== FOTOS (Cloudinary) =====================
// Pede ao Cloudinary uma versão do tamanho certo (bem mais leve que a foto original) e em
// formato moderno (f_auto também converte HEIC pra algo que qualquer navegador mostra).
// Se a transformação falhar por qualquer motivo, a imagem cai de volta para a original.
export const IMG_COVER = 'c_fill,g_auto,w_720,h_405,q_auto,f_auto';
export const IMG_THUMB = 'c_fill,g_auto,w_160,h_160,q_auto,f_auto';
export const IMG_FULL = 'c_limit,w_1600,q_auto,f_auto';
export const cld = (url, transform) => {
    if (typeof url !== 'string' || !url.includes('res.cloudinary.com')) return url;
    const i = url.indexOf('/upload/');
    return i < 0 ? url : `${url.slice(0, i + 8)}${transform}/${url.slice(i + 8)}`;
};
export const imgHtml = (url, transform) =>
    `<img class="lazy-img" src="${escapeHtml(cld(url, transform))}" data-orig="${escapeHtml(url)}" alt="" loading="lazy" crossorigin="anonymous" onload="this.classList.add('loaded')" onerror="if(this.dataset.orig&&this.getAttribute('src')!==this.dataset.orig){this.src=this.dataset.orig}">`;
