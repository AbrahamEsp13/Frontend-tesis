import { API_URL } from '../config';

// El backend en un hosting gratuito (Render) se apaga sin visitas y tarda hasta un minuto en encender.
// Al abrir el inicio de sesión se le "despierta" (GET /api/salud) mientras el usuario escribe.

const INTERVALO_MS = 3000;
const ESPERA_MAXIMA_MS = 90_000;
let despierto = false;
let enCurso = null;

async function responde() {
  try {
    const respuesta = await fetch(`${API_URL}/api/salud`, { cache: 'no-store' });
    return respuesta.ok;
  } catch {
    return false; // apagado (o el 502 del hosting mientras enciende, que llega sin CORS)
  }
}

/**
 * Resuelve true cuando el servidor responde (o false si no respondió en 90 s).
 * Varias llamadas comparten la misma espera.
 */
export function esperarServidor() {
  if (despierto) return Promise.resolve(true);
  if (!enCurso) {
    enCurso = (async () => {
      const limite = Date.now() + ESPERA_MAXIMA_MS;
      while (Date.now() < limite) {
        if (await responde()) {
          despierto = true;
          return true;
        }
        await new Promise((listo) => { setTimeout(listo, INTERVALO_MS); });
      }
      return false;
    })().finally(() => { enCurso = null; });
  }
  return enCurso;
}

export const servidorDespierto = () => despierto;
