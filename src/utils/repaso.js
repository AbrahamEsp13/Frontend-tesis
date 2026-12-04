// 6.2 Repaso espaciado: utilidades sin React.

/** Las opciones en otro orden (Fisher-Yates): en el repaso no se debe recordar la posición, sino la respuesta. */
export function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** "mañana", "en 3 días"... */
export const textoDias = (dias) => (dias === 1 ? 'mañana' : `en ${dias} días`);

/** Día "2026-12-07" (ya en la zona de la escuela) -> "lunes, 7 de diciembre". */
export function textoFechaDia(dia) {
  if (!dia) return '';
  const [anio, mes, numero] = dia.split('-').map(Number);
  return new Date(anio, mes - 1, numero).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
}
