/** Documentos largos: rango de páginas (fase 1) y capítulos (fase 3) con los que se genera el examen. */

/**
 * Mensaje si el rango escrito no es válido; null si es válido o está vacío (= todo el documento).
 * `total` (opcional): páginas del PDF, si ya se analizó.
 */
export function problemaRango(inicio, fin, total = null) {
  const desde = inicio === '' ? null : Number(inicio);
  const hasta = fin === '' ? null : Number(fin);
  if ([desde, hasta].some((n) => n !== null && (!Number.isInteger(n) || n < 1))) {
    return 'Las páginas deben ser números enteros a partir de 1.';
  }
  if (desde && hasta && hasta < desde) return 'La página final debe ser igual o mayor que la inicial.';
  if (total && desde && desde > total) return `El PDF tiene ${total} página${total === 1 ? '' : 's'}.`;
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

/** "págs. 4 a 7" o "pág. 4". */
export function textoPaginasCapitulo({ pagina_inicio: desde, pagina_fin: hasta }) {
  return desde === hasta ? `pág. ${desde}` : `págs. ${desde} a ${hasta}`;
}

/** El documento parece escaneado si al menos un tercio de sus páginas no tiene texto. */
export function pareceEscaneado(documento) {
  return Boolean(documento && documento.paginas_sin_texto * 3 >= documento.paginas_totales);
}
