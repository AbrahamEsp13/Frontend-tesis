import { request } from './cliente';

// 6.7 Notas personales del estudiante en las preguntas de la revisión. Privadas: el docente no las ve.
// La nota sigue a la pregunta: la misma aparece en todos sus intentos de ese examen.

/** { notas: { "<índice>": { texto, fecha } }, max_caracteres }. */
export const notasDelIntento = (intentoId) => request(`/api/intentos/${intentoId}/notas`);

/** Guarda la nota de la pregunta; con texto vacío la borra. Devuelve { nota: { texto, fecha } | null }. */
export const guardarNota = (intentoId, indice, texto) =>
  request(`/api/intentos/${intentoId}/notas/${indice}`, { method: 'PUT', body: { texto } });

/** Todas sus notas: { examenes: [{ id, nombre_examen, materia, intento_id, notas: [{ indice, numero, pregunta, texto, fecha }] }] }. */
export const misNotas = () => request('/api/notas');
