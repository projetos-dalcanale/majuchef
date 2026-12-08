// Valor gasto e local: "Quanto deu?", bairro/cidade e busca no OpenStreetMap.
// ===================== VALOR E LOCAL =====================
// valor: número em reais (a conta toda dos dois) ou null. Aceita "180", "180,50", "1.234,56", "R$ 75".
export const parseValor = (s) => {
    let t = String(s ?? '').replace(/r\$|\s/gi, '');
    if (!t) return null;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
export const casasValor = (n) => Number.isInteger(n) ? 0 : 2;
export const fmtValor = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: casasValor(n), maximumFractionDigits: 2 });
export const valorNoCampo = (n) => typeof n === 'number' ? n.toLocaleString('pt-BR', { minimumFractionDigits: casasValor(n), maximumFractionDigits: 2, useGrouping: false }) : String(n ?? '');
export const textoLocal = (o) => [o?.bairro, o?.cidade].map(s => (s || '').trim()).filter(Boolean).join(', ');
// coordenadas do link que o "Estou aqui" grava (https://www.google.com/maps?q=lat,lng)
export const coordsDoLink = (endereco) => {
    const m = /maps\?q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(endereco || '');
    return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null;
};
// Bairro e cidade pelo OpenStreetMap (Nominatim). Devolve null se não deu (sem internet, demora, nada achado).
export const buscarBairro = async (lat, lng) => {
    if (!navigator.onLine) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}&zoom=16&addressdetails=1&accept-language=pt-BR`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) return null;
        const a = (await res.json()).address || {};
        const bairro = a.suburb || a.neighbourhood || a.city_district || a.quarter || '';
        const cidade = a.city || a.town || a.village || a.municipality || '';
        return bairro || cidade ? { bairro, cidade } : null;
    } catch (e) {
        return null;
    } finally {
        clearTimeout(timer);
    }
};
