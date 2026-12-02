import { request } from './cliente';

// Notificaciones dentro de la app (4.8).

/**
 * Las más recientes: { data: [{ id, tipo, cuestionario_id, nombre_examen, cantidad, estudiante,
 * fecha_limite, fecha, leida }], no_leidas }.
 * tipo: 'nuevo_examen' | 'por_vencer' (estudiante) | 'entregas' (docente).
 */
export const listarNotificaciones = () => request('/api/notificaciones');

export const marcarNotificacionLeida = (id) => request(`/api/notificaciones/${id}/leida`, { method: 'PUT' });

export const marcarTodasLeidas = () => request('/api/notificaciones/leidas', { method: 'PUT' });

/** Recibir o no los avisos por correo. Devuelve { correo }. */
export const guardarPreferenciasNotificaciones = ({ correo }) =>
  request('/api/notificaciones/preferencias', { method: 'PUT', body: { correo } });
