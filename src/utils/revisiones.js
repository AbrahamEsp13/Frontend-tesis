// 6.8 Solicitudes de revisión de calificación.

/** "1.5 de 3 puntos" a partir de la fracción (0 a 1) y los puntos de la pregunta. */
export const textoPuntaje = (fraccion, puntos) => {
  const valor = Math.round(fraccion * puntos * 100) / 100;
  return `${valor} de ${puntos} ${puntos === 1 ? 'punto' : 'puntos'}`;
};
