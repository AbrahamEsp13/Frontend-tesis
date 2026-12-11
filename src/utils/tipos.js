// 4.2 Tipos de pregunta (deben coincidir con calificacion.py en el backend).
// - opcion_multiple (o sin `tipo`, las anteriores) y verdadero_falso se responden eligiendo una opción;
// - respuesta_corta se escribe; `respuesta_correcta` es la respuesta modelo y la califica la IA
//   (intento.respuestas_cortas[índice] = { texto, puntaje: 0 | 0.5 | 1, comentario, estado }).

export const OPCION_MULTIPLE = 'opcion_multiple';
export const VERDADERO_FALSO = 'verdadero_falso';
export const RESPUESTA_CORTA = 'respuesta_corta';

export const TIPOS_PREGUNTA = [
  { valor: OPCION_MULTIPLE, texto: 'Opción múltiple', icono: 'list', detalle: 'Cuatro opciones, una correcta.' },
  { valor: VERDADERO_FALSO, texto: 'Verdadero o falso', icono: 'rule', detalle: 'Una afirmación para juzgar.' },
  { valor: RESPUESTA_CORTA, texto: 'Respuesta corta', icono: 'short_text', detalle: 'El alumno escribe; la IA la califica.' },
];

export const tipoDe = (pregunta) =>
  ([OPCION_MULTIPLE, VERDADERO_FALSO, RESPUESTA_CORTA].includes(pregunta?.tipo) ? pregunta.tipo : OPCION_MULTIPLE);

export const esCorta = (pregunta) => tipoDe(pregunta) === RESPUESTA_CORTA;
export const esVerdaderoFalso = (pregunta) => tipoDe(pregunta) === VERDADERO_FALSO;
export const nombreTipo = (pregunta) => TIPOS_PREGUNTA.find((t) => t.valor === tipoDe(pregunta))?.texto ?? '';

/** ¿Hay respuesta? (un texto en blanco no cuenta). */
export const estaRespondida = (valor) => (typeof valor === 'string' ? valor.trim() !== '' : valor !== undefined && valor !== null);

/**
 * De 0 a 1: cuánto valió la respuesta. Las de opción, 0 o 1; las cortas, el puntaje que se les dio
 * (`corta` = intento.respuestas_cortas[índice]).
 */
export function fraccionDeAcierto(pregunta, valor, corta) {
  if (esCorta(pregunta)) return Number(corta?.puntaje) || 0;
  return valor !== undefined && valor === pregunta.respuesta_correcta ? 1 : 0;
}

/**
 * Atajo con el intento completo (índice = el de la pregunta en el examen).
 * 6.8: si el docente aceptó una revisión de una pregunta de opción, vale lo que él decidió (`intento.ajustes`).
 */
export function fraccionEnIntento(pregunta, intento, indice) {
  const ajuste = intento.ajustes?.[String(indice)];
  if (ajuste?.puntaje != null) return Math.min(1, Math.max(0, Number(ajuste.puntaje) || 0));
  return fraccionDeAcierto(pregunta, intento.respuestas?.[String(indice)], intento.respuestas_cortas?.[String(indice)]);
}

/** Texto para el puntaje de una respuesta corta. */
export function estadoCorta(corta) {
  if (!corta || corta.estado === 'oculta') return null;
  if (corta.estado === 'pendiente') return { texto: 'Por revisar', icono: 'pending', clase: 'text-amber-700 dark:text-amber-400' };
  const puntaje = Number(corta.puntaje) || 0;
  if (puntaje >= 1) return { texto: 'Correcta', icono: 'check_circle', clase: 'text-green-600 dark:text-green-400' };
  if (puntaje > 0) return { texto: 'Parcialmente correcta', icono: 'contrast', clase: 'text-amber-600 dark:text-amber-400' };
  return { texto: corta.estado === 'vacia' ? 'Sin respuesta' : 'Incorrecta', icono: 'cancel', clase: 'text-red-600 dark:text-red-400' };
}

/** Pregunta nueva agregada a mano en el editor, según su tipo. */
export function preguntaNueva(tipo = OPCION_MULTIPLE) {
  const base = { tipo, justificacion_pedagogica: '...', puntuacion: 1, origen: 'manual' };
  if (tipo === VERDADERO_FALSO) {
    return { ...base, pregunta: 'Escribe aquí una afirmación...', opciones: ['Verdadero', 'Falso'], respuesta_correcta: 'Verdadero' };
  }
  if (tipo === RESPUESTA_CORTA) {
    return { ...base, pregunta: 'Nueva pregunta...', opciones: [], respuesta_correcta: 'Respuesta modelo...', justificacion_pedagogica: 'Qué debe mencionar la respuesta para ser correcta...' };
  }
  return { ...base, pregunta: 'Nueva pregunta...', opciones: ['Opción 1', 'Opción 2', 'Opción 3', 'Opción 4'], respuesta_correcta: 'Opción 1' };
}
