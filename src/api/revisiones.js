import { request } from './cliente';

// 6.8 Pedir revisión de una calificación: el estudiante explica por qué su respuesta es válida y el docente
// la acepta (ajusta el puntaje y se recalcula la calificación) o la rechaza con un comentario.
// Una solicitud: { id, intento_id, estado: 'pendiente' | 'aceptada' | 'rechazada', argumento, puntaje_anterior,
// puntaje_nuevo, calificacion_anterior, calificacion_nueva, respuesta_docente, fecha, fecha_resuelta }.

/** { solicitudes: { "<índice>": solicitud }, restantes, min_caracteres, max_caracteres } (estudiante o docente del examen). */
export const revisionesDelIntento = (intentoId) => request(`/api/intentos/${intentoId}/revisiones`);

/** Crea la solicitud de la pregunta o cambia su argumento si sigue pendiente. Devuelve { solicitud }. */
export const pedirRevision = (intentoId, indice, argumento) =>
  request(`/api/intentos/${intentoId}/revisiones/${indice}`, { method: 'POST', body: { argumento } });

/** Retira la solicitud pendiente. */
export const retirarRevision = (intentoId, indice) =>
  request(`/api/intentos/${intentoId}/revisiones/${indice}`, { method: 'DELETE' });

/**
 * Docente: { solicitudes: [solicitud + { estudiante, indice, pregunta: { texto, tipo, respuesta_correcta, puntos,
 * version_equivalente }, respuesta_estudiante, comentario_ia, puntaje_actual, calificacion_actual }], pendientes }.
 */
export const revisionesDelExamen = (examenId) => request(`/api/cuestionarios/${examenId}/revisiones`);

/** Docente: decision 'aceptar' (puntaje 0.5 o 1) o 'rechazar' (con respuesta). Devuelve { solicitud, calificacion }. */
export const resolverRevision = (solicitudId, { decision, puntaje = 1, respuesta = '' }) =>
  request(`/api/revisiones/${solicitudId}`, { method: 'PUT', body: { decision, puntaje, respuesta } });
