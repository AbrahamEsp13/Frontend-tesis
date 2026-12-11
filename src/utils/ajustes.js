// 6.10 Ajustes por alumno que asigna el docente: tiempo extra, letra grande y lectura en voz alta.
import { textoOpcion } from './orden';

export const OPCIONES_TIEMPO_EXTRA = [
  { valor: 0, texto: 'Sin tiempo extra' },
  { valor: 25, texto: '+25 %' },
  { valor: 50, texto: '+50 %' },
  { valor: 100, texto: '+100 % (el doble)' },
];

export const SIN_AJUSTES = { tiempo_extra: 0, letra_grande: false, lectura_voz: false };

export const tieneAjustes = (ajustes) =>
  !!ajustes && (ajustes.tiempo_extra > 0 || ajustes.letra_grande || ajustes.lectura_voz);

/** Minutos para responder con el tiempo extra (redondeados), o null sin tiempo límite. */
export function minutosConExtra(tiempoLimite, ajustes) {
  if (!tiempoLimite) return null;
  return Math.round((tiempoLimite * (100 + (ajustes?.tiempo_extra || 0))) / 100);
}

/** Etiquetas cortas de los ajustes activos: [{ icono, texto }]. */
export function resumenAjustes(ajustes) {
  if (!ajustes) return [];
  const chips = [];
  if (ajustes.tiempo_extra > 0) chips.push({ icono: 'more_time', texto: `+${ajustes.tiempo_extra} % de tiempo` });
  if (ajustes.letra_grande) chips.push({ icono: 'format_size', texto: 'Letra grande' });
  if (ajustes.lectura_voz) chips.push({ icono: 'volume_up', texto: 'Lectura en voz alta' });
  return chips;
}

/** Texto que se lee en voz alta de una pregunta: enunciado y opciones con su número (el de la tecla). */
export function textoParaLeer(pregunta, indice, total, { conOpciones = true } = {}) {
  const partes = [`Pregunta ${indice + 1} de ${total}.`, pregunta.pregunta];
  if (conOpciones) {
    (pregunta.opciones || []).forEach((opcion, i) => {
      partes.push(`Opción ${i + 1}: ${textoOpcion(pregunta, opcion)}.`);
    });
  }
  return partes.join(' ');
}
