// 5.12: preguntas que el estudiante marcó "para revisar después". Son solo una ayuda suya: no van al
// servidor ni afectan la calificación. Se guardan en este navegador por intento (inicio), para que
// sigan ahí si recarga la página, y se borran al entregar.

const clave = (inicio) => `quizai_marcas_${inicio}`;

/** Índices marcados (en el orden en que el estudiante ve las preguntas). */
export function leerMarcas(inicio) {
  if (inicio == null) return [];
  try {
    const guardadas = JSON.parse(localStorage.getItem(clave(inicio)));
    return Array.isArray(guardadas) ? guardadas.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

export function guardarMarcas(inicio, indices) {
  if (inicio == null) return;
  try {
    if (indices.length) localStorage.setItem(clave(inicio), JSON.stringify(indices));
    else localStorage.removeItem(clave(inicio));
  } catch { /* sin almacenamiento: las marcas duran mientras la página esté abierta */ }
}

export function borrarMarcas(inicio) {
  guardarMarcas(inicio, []);
}
