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
 * secciones = { examen, respuestas, clave, clave_compacta }; versiones (2.6) = [{ letra, preguntas_json }] o null.
 * Con varias versiones salen el examen y la hoja de cada una; después, la clave compacta (5.6, una sola
 * con todas las versiones) y las claves completas de cada versión. Una sola versión (5.7: las preguntas
 * elegidas, en su orden) se imprime con sus preguntas pero sin letra de versión.
 */
export function partesDocumento({ examen, secciones, versiones = null }) {
  const lista = versiones?.length
    ? versiones.map((v) => ({ ...examen, preguntas_json: v.preguntas_json, version: versiones.length > 1 ? v.letra : undefined }))
    : [examen];
  const totalVersiones = lista.length;
  const parte = (variante, ex) => ({ clave: `${variante}-${ex.version ?? 'unica'}`, variante, examen: ex, totalVersiones });
  return [
    ...lista.flatMap((ex) => [
      secciones.examen && parte('examen', ex),
      secciones.respuestas && parte('respuestas', ex),
    ]),
    secciones.clave_compacta && { ...parte('clave_compacta', examen), versiones: lista },
    ...lista.map((ex) => secciones.clave && parte('clave', ex)),
  ].filter(Boolean);
}

const NOMBRES_PARTE = { examen: 'Examen', respuestas: 'Hoja de respuestas', clave: 'Clave del docente', clave_compacta: 'Clave compacta' };

/** "Examen · versión B" para la lista de la vista previa. */
export function nombreParte(parte) {
  const nombre = NOMBRES_PARTE[parte.variante];
  return parte.totalVersiones > 1 && parte.variante !== 'clave_compacta' ? `${nombre} · versión ${parte.examen.version}` : nombre;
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

// ===== Diseño del examen impreso (5.4): letra, columnas de preguntas y de opciones =====
// Solo cambia el examen. La hoja de respuestas conserva su geometría, porque la lee la foto.

export const LETRAS = [
  { valor: 'chica', texto: 'Chica' },
  { valor: 'normal', texto: 'Normal' },
  { valor: 'grande', texto: 'Grande', detalle: 'Para alumnos con baja visión' },
];
export const COLUMNAS_PREGUNTAS = [
  { valor: 1, texto: 'Una columna' },
  { valor: 2, texto: 'Dos columnas' },
];
export const ACOMODOS_OPCIONES = [
  { valor: 'renglon', texto: 'Una por renglón' },
  { valor: 'compactas', texto: 'En columnas si son cortas' },
];

export const DISENO_PREDETERMINADO = { letra: 'normal', columnas: 1, opciones: 'renglon' };

/** Medidas de cada letra: texto (pt) y, en mm, separación entre preguntas, círculo y renglón de respuesta corta. */
export const ESCALAS_LETRA = {
  chica: { pt: 9, separacion: 3.5, circulo: 4, renglon: 6.5 },
  normal: { pt: 10.5, separacion: 5, circulo: 4.5, renglon: 7 },
  grande: { pt: 13, separacion: 6, circulo: 5.5, renglon: 9 },
};

export const SEPARACION_COLUMNAS = 8; // mm entre las dos columnas de preguntas
export const SANGRIA_OPCIONES = 6; // mm
const SEPARACION_OPCIONES = 4; // mm entre columnas de opciones
const MM_POR_PT = 25.4 / 72;
const ANCHO_LETRA = 0.55; // ancho promedio de un carácter, en em (holgado para no partir renglones)

/** Diseño completo y válido a partir de uno guardado o parcial. */
export function disenoValido(diseno) {
  const d = { ...DISENO_PREDETERMINADO, ...(diseno ?? {}) };
  return {
    letra: ESCALAS_LETRA[d.letra] ? d.letra : DISENO_PREDETERMINADO.letra,
    columnas: d.columnas === 2 ? 2 : 1,
    opciones: d.opciones === 'compactas' ? 'compactas' : 'renglon',
  };
}

/** Ancho en mm de cada pregunta según el diseño (una o dos columnas). */
export function anchoPregunta(diseno, anchoArea = areaUtil('carta').ancho) {
  return diseno.columnas === 2 ? (anchoArea - SEPARACION_COLUMNAS) / 2 : anchoArea;
}

/**
 * En cuántas columnas van las opciones de una pregunta: las más que quepan con cada opción en
 * un solo renglón (4, o 3 si son tres; luego 2), o 1 si alguna es larga o el diseño no lo pide.
 */
export function columnasOpciones(opciones, diseno, anchoMm) {
  const n = opciones.length;
  if (diseno.opciones !== 'compactas' || n < 2) return 1;
  const { pt, circulo } = ESCALAS_LETRA[diseno.letra];
  const largo = Math.max(...opciones.map((op) => String(op ?? '').length));
  const necesita = largo * pt * MM_POR_PT * ANCHO_LETRA + circulo + 2; // texto + círculo + separación
  const disponible = anchoMm - SANGRIA_OPCIONES;
  const candidatas = [...new Set([Math.min(n === 3 ? 3 : 4, n), 2])];
  return candidatas.find((k) => (disponible - SEPARACION_OPCIONES * (k - 1)) / k >= necesita) ?? 1;
}

const CLAVE_DISENO = 'quizai_diseno_impresion';

/** Último diseño que usó el docente en este navegador. */
export const disenoGuardado = () => {
  try { return disenoValido(JSON.parse(localStorage.getItem(CLAVE_DISENO))); } catch { return { ...DISENO_PREDETERMINADO }; }
};

export const guardarDiseno = (diseno) => {
  try { localStorage.setItem(CLAVE_DISENO, JSON.stringify(disenoValido(diseno))); } catch { /* sin almacenamiento */ }
};

/** Clave de un diseño con el papel y el formato con que se midió (para guardar su conteo de páginas). */
export const claveConteo = (diseno, tamano, formato) =>
  `${diseno.letra}-${diseno.columnas}-${diseno.opciones}-${tamano}-${formato?.id ?? 'blanca'}`;

// ===== Espacio de las respuestas cortas en el examen impreso (5.5) =====
// Se guarda en la pregunta: espacio_impreso = { renglones: 1 a 10, recuadro: bool }. Sin él, 3 renglones.
// Con recuadro, el alumno escribe libre (o dibuja) en un recuadro del alto de esos renglones.

export const MAX_RENGLONES = 10;
export const ESPACIO_PREDETERMINADO = { renglones: 3, recuadro: false };

/** Espacio para responder una pregunta de respuesta corta, siempre válido. */
export function espacioDe(pregunta) {
  const guardado = pregunta?.espacio_impreso ?? {};
  const renglones = Math.round(Number(guardado.renglones));
  return {
    renglones: renglones >= 1 && renglones <= MAX_RENGLONES ? renglones : ESPACIO_PREDETERMINADO.renglones,
    recuadro: guardado.recuadro === true,
  };
}

// ===== Clave compacta (5.6) =====
// Una hoja con la letra correcta de cada pregunta en cada versión, para calificar a mano rápido.
// Bloques de renglones lado a lado: # | A | B | C | D.

export const CLAVE_COMPACTA = { anchoNumero: 9, anchoVersion: 10, separacion: 6, minimoRenglones: 10 }; // mm

/**
 * Cómo repartir las preguntas en bloques de la clave compacta: [[desde, hasta)], todos del mismo alto
 * salvo el último. Caben tantos bloques por renglón como permita el ancho con esas versiones.
 */
export function bloquesClaveCompacta(totalPreguntas, totalVersiones, anchoMm = areaUtil('carta').ancho) {
  if (totalPreguntas <= 0) return [];
  const { anchoNumero, anchoVersion, separacion, minimoRenglones } = CLAVE_COMPACTA;
  const anchoBloque = anchoNumero + Math.max(1, totalVersiones) * anchoVersion;
  const porRenglon = Math.max(1, Math.floor((anchoMm + separacion) / (anchoBloque + separacion)));
  // Pocos bloques altos antes que muchos de dos o tres preguntas
  const renglones = Math.max(Math.min(minimoRenglones, totalPreguntas), Math.ceil(totalPreguntas / porRenglon));
  return Array.from({ length: Math.ceil(totalPreguntas / renglones) }, (_, k) =>
    [k * renglones, Math.min(totalPreguntas, (k + 1) * renglones)]);
}
