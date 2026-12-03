// Reglas compartidas por la impresión (components/impresion/ZonaImpresion) y su vista previa (5.3):
// tamaño de hoja, márgenes, partes del documento, textos de los márgenes y cómo se reparte en páginas.

/** Tamaño de cada papel en mm (el valor coincide con TAMANOS de utils/formatos.js). */
export const PAPELES = {
  carta: { ancho: 215.9, alto: 279.4, css: 'letter' },
  oficio: { ancho: 216, alto: 340, css: '216mm 340mm' },
};

/** Márgenes de @page en mm. Abajo hay más espacio para "Página N de M". */
export const MARGENES = { arriba: 14, derecha: 14, abajo: 16, izquierda: 14 };

export const PX_POR_MM = 96 / 25.4;

export const papelDe = (tamano) => PAPELES[tamano] ?? PAPELES.carta;

/** Área donde va el contenido (sin márgenes), en mm. */
export function areaUtil(tamano) {
  const papel = papelDe(tamano);
  return {
    ancho: papel.ancho - MARGENES.izquierda - MARGENES.derecha,
    alto: papel.alto - MARGENES.arriba - MARGENES.abajo,
  };
}

/**
 * Partes del documento en el orden en que se imprimen. Cada parte empieza en una hoja nueva.
 * secciones = { examen, respuestas, clave }; versiones (2.6) = [{ letra, preguntas_json }] o null.
 * Con varias versiones salen el examen y la hoja de cada una, y al final las claves de todas.
 */
export function partesDocumento({ examen, secciones, versiones = null }) {
  const lista = versiones?.length > 1
    ? versiones.map((v) => ({ ...examen, preguntas_json: v.preguntas_json, version: v.letra }))
    : [examen];
  const totalVersiones = lista.length;
  const parte = (variante, ex) => ({ clave: `${variante}-${ex.version ?? 'unica'}`, variante, examen: ex, totalVersiones });
  return [
    ...lista.flatMap((ex) => [
      secciones.examen && parte('examen', ex),
      secciones.respuestas && parte('respuestas', ex),
    ]),
    ...lista.map((ex) => secciones.clave && parte('clave', ex)),
  ].filter(Boolean);
}

const NOMBRES_PARTE = { examen: 'Examen', respuestas: 'Hoja de respuestas', clave: 'Clave del docente' };

/** "Examen · versión B" para la lista de la vista previa. */
export function nombreParte(parte) {
  const nombre = NOMBRES_PARTE[parte.variante];
  return parte.totalVersiones > 1 ? `${nombre} · versión ${parte.examen.version}` : nombre;
}

/**
 * Textos de los márgenes. Desde la segunda hoja va un encabezado compacto (escuela y título);
 * en todas, el pie del formato y "Página N de M".
 */
export function textosMargen({ formato, examen }) {
  const titulo = examen.nombre_examen || examen.nombre_documento || '';
  return {
    compacto: [formato?.datos?.escuela, titulo].filter(Boolean).join(' · '),
    pie: formato?.datos?.pie ?? '',
  };
}

/**
 * Reparte una parte en páginas a partir de lo que mide en pantalla, como lo hace el navegador:
 * un bloque que no cabe en lo que queda de la página pasa entero a la siguiente
 * (salvo que no quepa ni en una página vacía: entonces se corta por la altura).
 *
 * bloques = [{ arriba, abajo }] en px, relativos al inicio de la parte y en orden.
 * repetir = { arriba, abajo } del encabezado de una tabla (la clave), o null: el navegador lo repite
 * arriba de cada página que empieza dentro de la tabla, así que esas páginas tienen menos espacio.
 * Devuelve [{ desde, hasta, repite }] en px: la ventana de la parte que se ve en cada página y si
 * lleva el encabezado repetido.
 */
export function paginar({ bloques, altoTotal, altoPagina, repetir = null }) {
  const margen = 0.5; // tolerancia de redondeo (px)
  const repite = (inicio) => !!repetir && inicio >= repetir.abajo - margen;
  const capacidad = (inicio) => altoPagina - (repite(inicio) ? repetir.abajo - repetir.arriba : 0);
  const paginas = [];
  let inicio = 0;
  const cerrar = (hasta) => {
    paginas.push({ desde: inicio, hasta, repite: repite(inicio) });
    inicio = hasta;
  };
  for (const { arriba, abajo } of bloques) {
    if (abajo - inicio <= capacidad(inicio) + margen) continue;
    if (arriba > inicio + margen) cerrar(arriba);
    while (abajo - inicio > capacidad(inicio) + margen) cerrar(inicio + capacidad(inicio));
  }
  if (altoTotal > inicio + margen || paginas.length === 0) cerrar(Math.max(altoTotal, inicio));
  return paginas;
}
