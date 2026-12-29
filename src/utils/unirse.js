// 6.9 Unirse a una clase con código QR.
// El QR lleva un enlace /app/unirse/CODIGO: el estudiante lo abre con la cámara del celular,
// ve la clase y confirma. Si no tiene sesión, el enlace se guarda y se retoma al entrar.

const PREFIJO = '/app/unirse/';
const CLAVE_PENDIENTE = 'quizai_union_pendiente';

/** Enlace completo que lleva el QR de la clase. */
export const enlaceUnirse = (codigo) => `${window.location.origin}${PREFIJO}${encodeURIComponent(codigo)}`;

export const rutaUnirse = (codigo) => `${PREFIJO}${encodeURIComponent(codigo)}`;

export const esRutaUnirse = (pathname) => pathname.startsWith(PREFIJO);

/** Si el estudiante pega el enlace del QR en lugar del código, se toma el código del enlace. */
export function codigoDesdeTexto(texto) {
  const enlace = texto.match(/\/unirse\/([A-Za-z0-9-]+)/);
  return (enlace ? enlace[1] : texto).trim();
}

/** Sin sesión: se recuerda el enlace (solo en esta pestaña) para abrirlo al iniciar sesión. */
export function recordarUnionPendiente(pathname) {
  try { sessionStorage.setItem(CLAVE_PENDIENTE, pathname); } catch { /* sin almacenamiento */ }
}

export function hayUnionPendiente() {
  try { return !!sessionStorage.getItem(CLAVE_PENDIENTE); } catch { return false; }
}

/** Devuelve la ruta pendiente (y la olvida) o null. */
export function tomarUnionPendiente() {
  try {
    const ruta = sessionStorage.getItem(CLAVE_PENDIENTE);
    sessionStorage.removeItem(CLAVE_PENDIENTE);
    return ruta && esRutaUnirse(ruta) ? ruta : null;
  } catch {
    return null;
  }
}
