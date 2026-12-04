import { request } from './cliente';

// 6.1 Tutor: chat corto con la IA sobre una pregunta de un intento revisado (solo el estudiante).
// `indice` es la posición actual de la pregunta en el examen (la misma de la revisión).
// Ambas devuelven { mensajes: [{ rol: 'estudiante' | 'tutor', texto }], turnos_restantes, restantes, limite }.

export const verConversacionTutor = (intentoId, indice) => request(`/api/intentos/${intentoId}/tutor/${indice}`);

export const preguntarAlTutor = (intentoId, indice, mensaje) =>
  request(`/api/intentos/${intentoId}/tutor/${indice}`, { method: 'POST', body: { mensaje } });
