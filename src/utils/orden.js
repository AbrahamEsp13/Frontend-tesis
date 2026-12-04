// 2.6 Versiones del examen: cada intento puede ver las preguntas y las opciones en otro orden.
// orden = { preguntas: [índices originales en el orden mostrado], opciones: { "<índice original>": [posiciones originales] } }

/**
 * 5.7: ¿se le presentó la pregunta en este intento? Un examen impreso con solo algunas preguntas
 * deja un orden `parcial`: las demás no cuentan (ni como error) en la revisión ni en las estadísticas.
 */
export const fuePresentada = (intento, indice) =>
  !intento?.orden?.parcial || (intento.orden.preguntas ?? []).includes(indice);

const PREFIJO_LETRA = /^\s*\(?[a-zA-Z]\s*[).:-]\s*/;

/**
 * El texto que se muestra de una opción. Si las opciones se barajaron, se quita la letra que puso
 * la IA ("a) París" -> "París"): si no, aparecerían "c)", "a)", "d)"... en desorden.
 */
export const textoOpcion = (pregunta, opcion, barajadas = pregunta?.opciones_barajadas) =>
  (barajadas ? String(opcion).replace(PREFIJO_LETRA, '') : opcion);

/**
 * Las preguntas en el orden en que las vio el estudiante, para la revisión del intento:
 * [{ pregunta, indice (original), opciones: [{ texto, posicion (original) }], barajadas }].
 * Sin orden (o en intentos anteriores a 2.6), el orden original.
 */
export function enOrdenDelIntento(preguntas, orden) {
  const indices = orden?.preguntas?.length ? orden.preguntas.filter((i) => i < preguntas.length) : preguntas.map((_, i) => i);
  return indices.map((indice) => {
    const pregunta = preguntas[indice];
    const posiciones = orden?.opciones?.[String(indice)];
    const barajadas = Array.isArray(posiciones) && posiciones.length === pregunta.opciones.length;
    const lista = barajadas ? posiciones : pregunta.opciones.map((_, j) => j);
    return {
      pregunta,
      indice,
      barajadas,
      opciones: lista.map((posicion) => ({ texto: pregunta.opciones[posicion], posicion })),
    };
  });
}
