import { request } from './cliente';

/** Devuelve { creditos_disponibles } ya regenerados por el backend si cambió el día. */
export const obtenerCreditos = (usuarioId) =>
  request(`/api/usuarios/${usuarioId}/creditos`);

export const cambiarPassword = (usuarioId, { actual, nueva }) =>
  request(`/api/usuarios/${usuarioId}/password`, {
    method: 'PUT',
    body: { password_actual: actual, password_nueva: nueva },
  });

/** Borra la cuenta y sus datos. Requiere la contraseña. */
export const eliminarCuenta = (usuarioId, password) =>
  request(`/api/usuarios/${usuarioId}`, { method: 'DELETE', body: { password } });

/** Devuelve { status, usuario } con el usuario actualizado. */
export const actualizarPerfil = (usuarioId, datos) =>
  request(`/api/usuarios/${usuarioId}/perfil`, { method: 'PUT', body: datos });
