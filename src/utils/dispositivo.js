// 6.11 La app instalable (PWA) y los avisos en el dispositivo.
// - registrarServiceWorker: al cargar la app (public/sw.js).
// - El aviso "Instalar" del navegador (beforeinstallprompt) llega una sola vez y muy pronto: se guarda aquí
//   para ofrecerlo después desde Configuración.
// - Suscribirse/desuscribirse a los avisos push de este navegador.

import { borrarSuscripcion } from '../api/push';
import { obtenerToken } from '../api/token';

export const soportaServiceWorker = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

export const soportaPush = () =>
  soportaServiceWorker() && typeof window !== 'undefined' && 'PushManager' in window && 'Notification' in window;

/** ¿Se abrió como app instalada? */
export const esAppInstalada = () =>
  typeof window !== 'undefined'
  && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);

/** iPhone o iPad (también los iPad que se presentan como Mac). */
export const esIOS = () =>
  typeof navigator !== 'undefined'
  && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export function registrarServiceWorker() {
  if (!soportaServiceWorker()) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('No se pudo registrar el service worker', err));
  });
}

// ---------- Instalar ----------

let avisoInstalar = null;
const oyentes = new Set();
const avisarCambio = () => oyentes.forEach((fn) => fn());

export function escucharInstalacion() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // se ofrece desde Configuración, no en cuanto se abre la página
    avisoInstalar = e;
    avisarCambio();
  });
  window.addEventListener('appinstalled', () => {
    avisoInstalar = null;
    avisarCambio();
  });
}

export const puedeInstalar = () => !!avisoInstalar;

export function alCambiarInstalacion(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

/** Muestra el diálogo del navegador. Devuelve true si la instaló. */
export async function instalarApp() {
  if (!avisoInstalar) return false;
  const aviso = avisoInstalar;
  avisoInstalar = null;
  avisarCambio();
  await aviso.prompt();
  const { outcome } = await aviso.userChoice;
  return outcome === 'accepted';
}

// ---------- Avisos push ----------

/** De base64url (la clave del servidor) a los bytes que pide pushManager.subscribe. */
function aBytes(base64url) {
  const relleno = '='.repeat((4 - (base64url.length % 4)) % 4);
  const binario = atob((base64url + relleno).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binario, (c) => c.charCodeAt(0));
}

export async function suscripcionActual() {
  if (!soportaPush()) return null;
  const registro = await navigator.serviceWorker.getRegistration();
  return registro ? registro.pushManager.getSubscription() : null;
}

/** Crea (o reutiliza) la suscripción de este navegador con la clave del servidor. */
export async function suscribirNavegador(clavePublica) {
  const registro = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const existente = await registro.pushManager.getSubscription();
  const clave = aBytes(clavePublica);
  if (existente) {
    // Si el servidor cambió de claves, la suscripción anterior ya no sirve
    const actual = existente.options?.applicationServerKey;
    const igual = actual && new Uint8Array(actual).every((b, i) => b === clave[i]) && actual.byteLength === clave.length;
    if (igual || !actual) return existente;
    await existente.unsubscribe();
  }
  return registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
}

/**
 * Al cerrar sesión: este dispositivo deja de recibir los avisos de la cuenta (un celular compartido
 * no debe recibir los de otra persona). El token se toma antes de que la sesión lo borre.
 */
export function olvidarDispositivo() {
  const token = obtenerToken();
  suscripcionActual()
    .then(async (suscripcion) => {
      if (!suscripcion) return;
      if (token) await borrarSuscripcion(suscripcion.endpoint, token).catch(() => {});
      await suscripcion.unsubscribe();
    })
    .catch(() => {});
}
