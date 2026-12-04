// Hoja de respuestas legible con foto (4.10).
// IMPORTANTE: estas medidas (mm) deben coincidir con las de Backend-tesis/lectura_hojas.py,
// que lee la foto suponiendo exactamente esta disposiciÃ³n.

export const ANCHO = 180;
export const FILAS_POR_COLUMNA = 20;
export const MAX_COLUMNAS = 4;
export const MAX_OPCIONES = 6;
export const MARCA_GRANDE = 9;   // arriba a la izquierda: indica la orientaciÃ³n
export const MARCA = 7;
export const MARGEN_ARRIBA = 20; // 14 antes de 5.13 (el lector sigue sabiendo leer esas hojas)
export const MARGEN_ABAJO = 14;
export const ALTO_FILA = 8;
export const X_PRIMER_CIRCULO = 12;
export const PASO_CIRCULO = 7;
export const DIAMETRO = 5;
// 2.6 versiones impresas: fila "VersiÃ³n" en el margen de arriba, con el cÃ­rculo de su letra relleno
export const VERSION_Y = 7;
export const VERSION_X = 134; // centro del cÃ­rculo de la A (82.5 antes de 5.13)
export const VERSION_PASO = 8;
export const LETRAS_VERSION = 'ABCD';
// 5.13 nÃºmero de lista: renglÃ³n de decenas y de unidades (cÃ­rculos 0 a 9) que rellena el alumno
export const NUMERO_X = 38; // centro del cÃ­rculo del 0
export const NUMERO_PASO = 7;
export const NUMERO_Y = [7, 14]; // decenas, unidades
// Firma de esta disposiciÃ³n (x0, y0, x1, y1): una barra negra bajo la marca grande; sin ella, el lector
// sabe que la hoja se imprimiÃ³ antes de 5.13
export const FIRMA = [0, 11, 2.5, 19];

/**
 * GeometrÃ­a del recuadro para un examen: { columnas, filas, alto, anchoColumna, centros } en mm,
 * con centros[i][j] = [x, y] del cÃ­rculo j de la pregunta i. null si no cabe (no se puede leer con foto).
 */
export function disposicionHoja(opcionesPorPregunta) {
  const n = opcionesPorPregunta.length;
  if (n === 0 || Math.max(...opcionesPorPregunta) > MAX_OPCIONES) return null;
  const columnas = Math.ceil(n / FILAS_POR_COLUMNA);
  if (columnas > MAX_COLUMNAS) return null;
  const anchoColumna = ANCHO / columnas;
  if (X_PRIMER_CIRCULO + Math.max(...opcionesPorPregunta) * PASO_CIRCULO > anchoColumna) return null;
  const filas = Math.min(n, FILAS_POR_COLUMNA);
  const centros = opcionesPorPregunta.map((opciones, i) => {
    const columna = Math.floor(i / FILAS_POR_COLUMNA);
    const fila = i % FILAS_POR_COLUMNA;
    const x0 = columna * anchoColumna + X_PRIMER_CIRCULO + DIAMETRO / 2;
    const y = MARGEN_ARRIBA + fila * ALTO_FILA + ALTO_FILA / 2;
    return Array.from({ length: opciones }, (_, j) => [x0 + j * PASO_CIRCULO, y]);
  });
  return { columnas, filas, alto: MARGEN_ARRIBA + filas * ALTO_FILA + MARGEN_ABAJO, anchoColumna, centros };
}
