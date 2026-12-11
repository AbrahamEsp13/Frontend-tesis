/** Documentos largos (fase 1): rango de páginas del PDF con el que se genera el examen. */

/** Mensaje si el rango escrito no es válido; null si es válido o está vacío (= todo el documento). */
export function problemaRango(inicio, fin) {
  const desde = inicio === '' ? null : Number(inicio);
  const hasta = fin === '' ? null : Number(fin);
  if ([desde, hasta].some((n) => n !== null && (!Number.isInteger(n) || n < 1))) {
    return 'Las páginas deben ser números enteros a partir de 1.';
  }
  if (desde && hasta && hasta < desde) return 'La página final debe ser igual o mayor que la inicial.';
  return null;
}

/**
 * "las páginas 40 a 75 (de 300)" a partir de la respuesta del backend; '' si se usó el documento completo.
 */
export function textoRango({ pagina_inicio: desde, pagina_fin: hasta, paginas_totales: total } = {}) {
  if (!desde || !hasta || !total || (desde === 1 && hasta === total)) return '';
  const paginas = desde === hasta ? `la página ${desde}` : `las páginas ${desde} a ${hasta}`;
  return `${paginas} (de ${total})`;
}
