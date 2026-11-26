import { useEffect, useRef, useState } from 'react';

/** Id del botón de una opción, para mover el foco con el teclado. */
export const idOpcion = (pregunta, opcion) => `opcion-${pregunta}-${opcion}`;

const enfocarOpcion = (pregunta, opcion) => document.getElementById(idOpcion(pregunta, opcion))?.focus();

/** El estudiante está escribiendo o hay un diálogo abierto: los atajos no deben actuar. */
function atajosBloqueados(evento) {
  const objetivo = evento.target;
  if (objetivo instanceof HTMLElement && (objetivo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(objetivo.tagName))) {
    return true;
  }
  return !!document.querySelector('[role="dialog"]');
}

/**
 * Responder el examen con el teclado (plan 3.4).
 * - 1 a 9: elige esa opción en la pregunta actual (la última que tuvo el foco o se respondió).
 * - Flechas dentro de las opciones: cambian de opción (patrón de grupo de radio de ARIA).
 * - Tab: pasa a lo siguiente (cada grupo de opciones es una sola parada de tabulación).
 *
 * Devuelve:
 * - actual / setActual: índice de la pregunta actual;
 * - teclasOpciones(índice, nOpciones): manejador onKeyDown para el grupo de opciones.
 */
export function useTecladoExamen({ activo, preguntas, respuestas, seleccionar }) {
  const [actual, setActual] = useState(0);

  // El manejador global lee siempre los valores más recientes sin volver a registrarse.
  const estado = useRef({ actual, preguntas, seleccionar });
  useEffect(() => {
    estado.current = { actual, preguntas, seleccionar };
  });

  useEffect(() => {
    if (!activo) return undefined;
    const alPresionar = (evento) => {
      if (evento.ctrlKey || evento.metaKey || evento.altKey || atajosBloqueados(evento)) return;
      const numero = Number(evento.key);
      if (!Number.isInteger(numero) || numero < 1) return;
      const { actual: indice, preguntas: lista, seleccionar: elegir } = estado.current;
      const opciones = lista[indice]?.opciones ?? [];
      if (numero > opciones.length) return;
      evento.preventDefault();
      elegir(indice, opciones[numero - 1]);
      enfocarOpcion(indice, numero - 1);
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [activo]);

  const teclasOpciones = (indice, nOpciones) => (evento) => {
    if (!activo || nOpciones === 0) return;
    const opciones = preguntas[indice].opciones;
    const posicion = opciones.indexOf(respuestas[indice]); // -1 si aún no responde
    let destino = null;
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowRight') destino = (posicion + 1) % nOpciones;
    else if (evento.key === 'ArrowUp' || evento.key === 'ArrowLeft') destino = posicion < 0 ? nOpciones - 1 : (posicion - 1 + nOpciones) % nOpciones;
    else if (evento.key === 'Home') destino = 0;
    else if (evento.key === 'End') destino = nOpciones - 1;
    if (destino === null) return;
    evento.preventDefault();
    seleccionar(indice, opciones[destino]);
    enfocarOpcion(indice, destino);
  };

  return { actual, setActual, teclasOpciones };
}

export default useTecladoExamen;
