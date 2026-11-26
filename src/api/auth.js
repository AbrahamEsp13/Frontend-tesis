import { request } from './cliente';

/** Devuelve { mensaje, usuario }. */
export const iniciarSesion = (correo, password) =>
  request('/api/auth/login', { method: 'POST', body: { correo, password } });

/** 4.7: pide el enlace para restablecer la contraseña. Responde lo mismo exista o no la cuenta. */
export const solicitarRecuperacion = (correo) =>
  request('/api/auth/recuperar', { method: 'POST', body: { correo } });

/** Comprueba el enlace del correo. Devuelve { correo } (enmascarado) o lanza ApiError si venció. */
export const verificarEnlace = (token) =>
  request('/api/auth/restablecer/verificar', { method: 'POST', body: { token } });

export const restablecerPassword = (token, passwordNueva) =>
  request('/api/auth/restablecer', { method: 'POST', body: { token, password_nueva: passwordNueva } });

export const registrarUsuario = ({ nombre, correo, password, rol }) =>
  request('/api/auth/register', { method: 'POST', body: { nombre, correo, password, rol } });
