import { request } from './cliente';

// 6.11 Avisos en el dispositivo (Web Push).

/** { disponible, clave_publica }: si el servidor tiene avisos push y con qué clave suscribirse. */
export const obtenerClavePush = () => request('/api/push/clave');

/** Guarda este dispositivo para la cuenta en sesión. `suscripcion` = PushSubscription.toJSON(). */
export const guardarSuscripcion = ({ endpoint, keys }) =>
  request('/api/push/suscripciones', { method: 'POST', body: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } } });

/** Este dispositivo deja de recibir avisos. `token` permite hacerlo justo al cerrar sesión. */
export const borrarSuscripcion = (endpoint, token = null) =>
  request('/api/push/suscripciones', {
    method: 'DELETE',
    body: { endpoint },
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    keepalive: true,
  });

/** Manda un aviso de prueba a los dispositivos de la cuenta. Devuelve { enviados }. */
export const avisoDePrueba = () => request('/api/push/prueba', { method: 'POST' });
