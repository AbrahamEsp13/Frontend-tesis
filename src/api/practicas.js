import { request } from './cliente';

// Práctica adaptativa (2.3): preguntas nuevas, sin calificación, sobre lo que el estudiante falló.

/** Prácticas que le quedan hoy al estudiante: { restantes, limite }. */
export const cupoPracticas = () => request('/api/practicas/cupo');

/** Genera una práctica con los errores de un intento propio. Devuelve { practica, restantes }. */
export const crearPractica = (intentoId) =>
  request(`/api/intentos/${intentoId}/practica`, { method: 'POST' });

/** Devuelve { practica, nombre_examen, restantes }. */
export const obtenerPractica = (practicaId) => request(`/api/practicas/${practicaId}`);

/** Guarda las respuestas al terminar (una sola vez). Devuelve { practica }. */
export const terminarPractica = (practicaId, respuestas) =>
  request(`/api/practicas/${practicaId}/respuestas`, { method: 'PUT', body: { respuestas } });

/** 4.2: califica con la IA la respuesta corta de una pregunta (una vez). Devuelve { correccion }. */
export const corregirCortaPractica = (practicaId, indice, respuesta) =>
  request(`/api/practicas/${practicaId}/preguntas/${indice}/corregir`, { method: 'POST', body: { respuesta } });
