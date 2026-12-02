import { useState } from 'react';
import * as api from '../api/cuestionarios';

// Las preguntas nuevas llevan origen 'manual': no las generó la IA y no cuentan en la calidad del generador
import { preguntaNueva } from '../utils/tipos';

/**
 * Examen abierto (vista previa / edición del docente o intento del estudiante).
 * Trabaja sobre una COPIA del registro: los cambios sin guardar no afectan al historial.
 * Todas las actualizaciones son inmutables.
 */
export function useEditorExamen({ notificar, onGuardado }) {
  const [examen, setExamen] = useState(null);
  const [modoEdicion, setModoEdicion] = useState(false);

  const abrir = (registro) => {
    setExamen(structuredClone(registro));
    setModoEdicion(false);
  };

  const cerrar = () => {
    setExamen(null);
    setModoEdicion(false);
  };

  const cambiarPreguntas = (transformar) =>
    setExamen((ex) => ({ ...ex, preguntas_json: transformar(ex.preguntas_json) }));

  const actualizarPregunta = (indice, campo, valor) =>
    cambiarPreguntas((preguntas) => preguntas.map((p, i) => (i === indice ? { ...p, [campo]: valor } : p)));

  // Si se edita el texto de la opción correcta, la respuesta correcta se actualiza con ella
  // (antes quedaba apuntando al texto viejo y ninguna opción contaba como correcta).
  const actualizarOpcion = (indicePregunta, indiceOpcion, valor) =>
    cambiarPreguntas((preguntas) => preguntas.map((p, i) => {
      if (i !== indicePregunta) return p;
      const textoAnterior = p.opciones[indiceOpcion];
      return {
        ...p,
        opciones: p.opciones.map((op, j) => (j === indiceOpcion ? valor : op)),
        respuesta_correcta: p.respuesta_correcta === textoAnterior ? valor : p.respuesta_correcta,
      };
    }));

  /** Cambia la pregunta por la que propuso la IA (4.3). Es otra pregunta: no hereda ids ni valoración. */
  const reemplazarPregunta = (indice, nueva) =>
    cambiarPreguntas((preguntas) => preguntas.map((p, i) => (i === indice ? { ...nueva } : p)));

  /** tipo: 'opcion_multiple' | 'verdadero_falso' | 'respuesta_corta' (4.2). */
  const agregarPregunta = (tipo) => cambiarPreguntas((preguntas) => [...preguntas, preguntaNueva(tipo)]);

  const eliminarPregunta = (indice) => cambiarPreguntas((preguntas) => preguntas.filter((_, i) => i !== indice));

  /**
   * Valora una pregunta generada (se guarda al momento, aunque el examen esté publicado).
   * Se muestra de inmediato y se revierte si el backend falla.
   */
  const valorar = async (indice, util, motivo = null) => {
    const anterior = examen.preguntas_json[indice]?.valoracion;
    actualizarPregunta(indice, 'valoracion', util === null ? undefined : { util, motivo: util ? null : motivo });
    try {
      // Por id de pregunta: si hay cambios sin guardar (preguntas borradas o movidas), la posición no coincide con la guardada
      await api.valorarPregunta(examen.id, examen.preguntas_json[indice]?.id ?? indice, { util, motivo });
      onGuardado?.();
    } catch (err) {
      actualizarPregunta(indice, 'valoracion', anterior);
      notificar('No se pudo guardar la valoración', err.message, 'error');
    }
  };

  /**
   * 2.6: toma las versiones equivalentes que devolvió el backend (por id de pregunta) sin tocar lo demás,
   * para que un guardado posterior no las reemplace por las anteriores.
   */
  const adoptarVariantes = (guardadas) => {
    const porId = new Map((guardadas || []).filter((p) => p.id).map((p) => [p.id, p.variantes]));
    cambiarPreguntas((preguntas) => preguntas.map((p) => {
      if (!p.id || !porId.has(p.id)) return p;
      const copia = { ...p };
      if (porId.get(p.id)) copia.variantes = porId.get(p.id);
      else delete copia.variantes;
      return copia;
    }));
    onGuardado?.();
  };

  const guardar = async () => {
    try {
      const { preguntas_json: guardadas } = await api.actualizarPreguntas(examen.id, examen.preguntas_json);
      // El backend asigna ids a las opciones nuevas (4.6): se adoptan para que un segundo guardado no los cambie
      if (Array.isArray(guardadas)) setExamen((ex) => ({ ...ex, preguntas_json: guardadas }));
      notificar('¡Cambios Guardados!', 'El examen se ha actualizado correctamente.', 'exito');
      setModoEdicion(false);
      onGuardado?.();
    } catch (err) {
      notificar('Error al Guardar', err.message, 'error');
    }
  };

  return {
    examen, modoEdicion, setModoEdicion,
    abrir, cerrar,
    actualizarPregunta, actualizarOpcion, reemplazarPregunta, agregarPregunta, eliminarPregunta, guardar, valorar, adoptarVariantes,
  };
}

export default useEditorExamen;
