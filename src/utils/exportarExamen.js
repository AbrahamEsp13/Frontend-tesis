import { puntosDePregunta } from './calificar';
import { textoPaginas } from './fuente';
import { esCorta, esVerdaderoFalso, nombreTipo } from './tipos';

// Exportar un examen (4.5): clave en .txt, Moodle (GIFT) y CSV de preguntas.
// La versión impresa (PDF) se arma en components/impresion.

export const letra = (indice) => String.fromCharCode(65 + indice); // 0 -> "A"

const PREFIJO_LETRA = /^\s*\(?[a-zA-Z]\s*[).:-]\s*/;

/**
 * Las opciones sin la letra que les pone la IA ("a) París" -> "París"), para poner las letras
 * al imprimir o dejar que Moodle las baraje. Solo se quita si TODAS las opciones la traen.
 */
export function opcionesSinLetra(pregunta) {
  const opciones = pregunta.opciones || [];
  const todas = opciones.length > 0 && opciones.every((op) => PREFIJO_LETRA.test(op));
  return todas ? opciones.map((op) => op.replace(PREFIJO_LETRA, '')) : opciones;
}

/** Letra de la respuesta correcta ("B") o "" si la clave no coincide con ninguna opción. */
export const letraCorrecta = (pregunta) => {
  const indice = (pregunta.opciones || []).indexOf(pregunta.respuesta_correcta);
  return indice >= 0 ? letra(indice) : '';
};

const tituloDe = (registro) => registro.nombre_examen || registro.nombre_documento || 'Examen';
const nombreArchivo = (texto) => texto.replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 80) || 'Examen';

function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}

/** Arma el texto de la clave del examen (preguntas, opciones, respuesta, puntos y retroalimentación). */
export function textoDelExamen(registro) {
  let contenido = `EXAMEN: ${tituloDe(registro)}\nGenerado por QuizAI\n========================\n\n`;
  registro.preguntas_json.forEach((p, indice) => {
    contenido += `${indice + 1}. ${p.pregunta}${esCorta(p) || esVerdaderoFalso(p) ? ` (${nombreTipo(p)})` : ''}\n`;
    (p.opciones || []).forEach((op) => { contenido += `   [  ] ${op}\n`; });
    contenido += `\n   ${esCorta(p) ? 'RESPUESTA MODELO' : 'CLAVE'}: ${p.respuesta_correcta}\n   Valor: ${puntosDePregunta(p)} puntos\n   Retroalimentación: ${p.justificacion_pedagogica}\n`;
    if (p.fuente) contenido += `   Fuente (${textoPaginas(p.fuente)}): ${p.fuente.texto.replace(/\s+/g, ' ')}\n`;
    contenido += `------------------------\n\n`;
  });
  return contenido;
}

/** Descarga la clave del examen como archivo .txt. */
export function exportarExamen(registro) {
  descargar(`Clave_${nombreArchivo(tituloDe(registro))}.txt`, textoDelExamen(registro), 'text/plain;charset=utf-8');
}

// ---------- Moodle (GIFT) ----------

/** En GIFT, ~ = # { } : y \ son especiales y se escapan con \. Los saltos de línea se vuelven espacios. */
export const escaparGift = (texto) =>
  String(texto ?? '').replace(/\s+/g, ' ').trim().replace(/([~=#{}:\\])/g, '\\$1');

/** Texto GIFT para importar en Moodle (Banco de preguntas > Importar > Formato GIFT). */
export function textoGift(registro) {
  const lineas = [`// ${tituloDe(registro)} (exportado desde QuizAI)`, ''];
  registro.preguntas_json.forEach((p, indice) => {
    const opciones = opcionesSinLetra(p);
    const correcta = (p.opciones || []).indexOf(p.respuesta_correcta);
    lineas.push(`// Pregunta ${indice + 1}: ${puntosDePregunta(p)} ${puntosDePregunta(p) === 1 ? 'punto' : 'puntos'}`);
    lineas.push(`::Pregunta ${indice + 1}:: ${escaparGift(p.pregunta)} {`);
    if (esVerdaderoFalso(p)) {
      lineas.push(`  ${p.respuesta_correcta === 'Verdadero' ? 'TRUE' : 'FALSE'}`); // tipo Verdadero/Falso de Moodle
    } else if (esCorta(p)) {
      // Ensayo: Moodle no califica bien respuestas abiertas por coincidencia; la respuesta modelo va como retroalimentación
      lineas.push(`  ####Respuesta modelo: ${escaparGift(p.respuesta_correcta)}. ${escaparGift(p.justificacion_pedagogica)}`);
    } else {
      opciones.forEach((op, i) => lineas.push(`  ${i === correcta ? '=' : '~'}${escaparGift(op)}`));
    }
    if (p.justificacion_pedagogica && !esCorta(p)) lineas.push(`  ####${escaparGift(p.justificacion_pedagogica)}`);
    lineas.push('}', '');
  });
  return lineas.join('\n');
}

export function exportarGift(registro) {
  descargar(`${nombreArchivo(tituloDe(registro))}_moodle_gift.txt`, textoGift(registro), 'text/plain;charset=utf-8');
}

// ---------- CSV de preguntas ----------

/** CSV (abre bien en Excel: BOM + separador ';') con una fila por pregunta. */
export function textoCsvPreguntas(registro) {
  const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const maxOpciones = Math.max(0, ...registro.preguntas_json.map((p) => (p.opciones || []).length));
  const encabezado = ['Número', 'Tipo', 'Pregunta', ...Array.from({ length: maxOpciones }, (_, i) => `Opción ${letra(i)}`),
    'Respuesta correcta', 'Texto de la respuesta', 'Puntos', 'Retroalimentación', 'Página del material'];
  const filas = registro.preguntas_json.map((p, indice) => {
    const opciones = opcionesSinLetra(p);
    const correcta = (p.opciones || []).indexOf(p.respuesta_correcta);
    return [
      indice + 1, nombreTipo(p), p.pregunta, ...Array.from({ length: maxOpciones }, (_, i) => opciones[i] ?? ''),
      letraCorrecta(p), correcta >= 0 ? opciones[correcta] : p.respuesta_correcta,
      puntosDePregunta(p), p.justificacion_pedagogica, p.fuente ? textoPaginas(p.fuente) : '',
    ];
  });
  return '﻿' + [encabezado, ...filas].map((f) => f.map(celda).join(';')).join('\r\n');
}

export function exportarCsvPreguntas(registro) {
  descargar(`${nombreArchivo(tituloDe(registro))}_preguntas.csv`, textoCsvPreguntas(registro), 'text/csv;charset=utf-8');
}
