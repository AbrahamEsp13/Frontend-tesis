import { useRef, useState } from 'react';
import * as api from '../api/cuestionarios';

// Las preguntas nuevas llevan origen 'manual': no las generó la IA y no cuentan en la calidad del generador
import { preguntaNueva } from '../utils/tipos';

const MAX_DESHACER = 50;
const CAMPOS_DEL_SERVIDOR = ['valoracion', 'variantes']; // se guardan al momento: "Deshacer" no los toca
const AGRUPAR_MS = 1500; // las teclas seguidas en el mismo campo son un solo cambio para "Deshacer"

let siguienteClave = 0;
/**
 * 5.11: clave local de una pregunta que aún no tiene id (nueva o duplicada), para que React siga
 * a su tarjeta al moverla. No se guarda: `guardar` la quita y el servidor le asigna su id.
 */
const conClave = (pregunta) => {
  siguienteClave += 1;
  return { ...pregunta, _clave: `nueva-${siguienteClave}` };
};
const sinClave = ({ _clave, ...pregunta }) => pregunta; // eslint-disable-line no-unused-vars

/** Copia de una pregunta como otra nueva: sin ids (el servidor da otros), valoración ni versiones equivalentes. */
function copiaDePregunta(pregunta) {
  const { id, ids_opciones, id_correcta, valoracion, variantes, _clave, ...resto } = structuredClone(pregunta); // eslint-disable-line no-unused-vars
  return conClave({ ...resto, origen: 'manual' });
}

/**
 * Examen abierto (vista previa / edición del docente o intento del estudiante).
 * Trabaja sobre una COPIA del registro: los cambios sin guardar no afectan al historial.
 * Todas las actualizaciones son inmutables.
 * 5.11: guarda los cambios a las preguntas para "Deshacer" (hasta MAX_DESHACER), mover y duplicar.
 */
export function useEditorExamen({ notificar, onGuardado }) {
  const [examen, setExamen] = useState(null);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [deshacer, setDeshacer] = useState([]); // [{ preguntas, descripcion }] del más antiguo al último
  const ultimoGrupo = useRef({ grupo: null, hora: 0 });

  const reiniciarHistorial = () => {
    setDeshacer([]);
    ultimoGrupo.current = { grupo: null, hora: 0 };
  };

  const abrir = (registro) => {
    setExamen(structuredClone(registro));
    setModoEdicion(false);
    reiniciarHistorial();
  };

  const cerrar = () => {
    setExamen(null);
    setModoEdicion(false);
    reiniciarHistorial();
  };

  /**
   * Aplica un cambio a las preguntas y lo anota para "Deshacer".
   * grupo: los cambios seguidos del mismo grupo (escribir en un campo) se deshacen juntos.
   */
  const cambiarPreguntas = (transformar, descripcion, grupo = null) => {
    if (descripcion && examen) {
      const ahora = Date.now();
      const anterior = ultimoGrupo.current;
      const mismoGrupo = grupo !== null && anterior.grupo === grupo && ahora - anterior.hora < AGRUPAR_MS;
      ultimoGrupo.current = { grupo, hora: ahora };
      if (!mismoGrupo) {
        const previas = examen.preguntas_json;
        setDeshacer((lista) => [...lista, { preguntas: previas, descripcion }].slice(-MAX_DESHACER));
      }
    }
    setExamen((ex) => ({ ...ex, preguntas_json: transformar(ex.preguntas_json) }));
  };

  /** Vuelve las preguntas a como estaban antes del último cambio. */
  const deshacerCambio = () => {
    const ultimo = deshacer[deshacer.length - 1];
    if (!ultimo) return;
    setDeshacer((lista) => lista.slice(0, -1));
    ultimoGrupo.current = { grupo: null, hora: 0 };
    // La valoración y las versiones equivalentes ya están guardadas en el servidor: se conservan las actuales
    setExamen((ex) => {
      const actuales = new Map(ex.preguntas_json.filter((p) => p.id).map((p) => [p.id, p]));
      return {
        ...ex,
        preguntas_json: ultimo.preguntas.map((p) => {
          const actual = actuales.get(p.id);
          if (!actual) return p;
          const copia = { ...p };
          for (const campo of CAMPOS_DEL_SERVIDOR) {
            if (actual[campo] === undefined) delete copia[campo];
            else copia[campo] = actual[campo];
          }
          return copia;
        }),
      };
    });
  };

  const actualizarPregunta = (indice, campo, valor) =>
    cambiarPreguntas(
      (preguntas) => preguntas.map((p, i) => (i === indice ? { ...p, [campo]: valor } : p)),
      `editar la pregunta ${indice + 1}`,
      `${indice}-${campo}`,
    );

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
    }), `editar una opción de la pregunta ${indicePregunta + 1}`, `${indicePregunta}-opcion-${indiceOpcion}`);

  /** Cambia la pregunta por la que propuso la IA (4.3). Es otra pregunta: no hereda ids ni valoración. */
  const reemplazarPregunta = (indice, nueva) =>
    cambiarPreguntas((preguntas) => preguntas.map((p, i) => (i === indice ? conClave(nueva) : p)), `cambiar la pregunta ${indice + 1}`);

  /** tipo: 'opcion_multiple' | 'verdadero_falso' | 'respuesta_corta' (4.2). */
  const agregarPregunta = (tipo) =>
    cambiarPreguntas((preguntas) => [...preguntas, conClave(preguntaNueva(tipo))], 'agregar una pregunta');

  const eliminarPregunta = (indice) =>
    cambiarPreguntas((preguntas) => preguntas.filter((_, i) => i !== indice), `eliminar la pregunta ${indice + 1}`);

  /**
   * 5.11: mueve la pregunta de `desde` a la posición `hasta`. Los intentos, reportes y versiones
   * siguen a cada pregunta por su id (4.6), así que cambiar el orden no los descuadra.
   */
  const moverPregunta = (desde, hasta) => {
    const total = examen?.preguntas_json?.length ?? 0;
    if (desde === hasta || hasta < 0 || hasta >= total) return;
    cambiarPreguntas((preguntas) => {
      const lista = [...preguntas];
      const [movida] = lista.splice(desde, 1);
      lista.splice(hasta, 0, movida);
      return lista;
    }, `mover la pregunta ${desde + 1}`);
  };

  /** 5.11: una copia de la pregunta justo debajo de ella, como pregunta nueva. */
  const duplicarPregunta = (indice) =>
    cambiarPreguntas((preguntas) => [
      ...preguntas.slice(0, indice + 1), copiaDePregunta(preguntas[indice]), ...preguntas.slice(indice + 1),
    ], `duplicar la pregunta ${indice + 1}`);

  /**
   * Valora una pregunta generada (se guarda al momento, aunque el examen esté publicado).
   * Se muestra de inmediato y se revierte si el backend falla.
   */
  const valorar = async (indice, util, motivo = null) => {
    const anterior = examen.preguntas_json[indice]?.valoracion;
    // Se guarda al momento en el servidor: no es un cambio del examen para "Deshacer"
    const ponerValoracion = (valor) =>
      cambiarPreguntas((preguntas) => preguntas.map((p, i) => (i === indice ? { ...p, valoracion: valor } : p)));
    ponerValoracion(util === null ? undefined : { util, motivo: util ? null : motivo });
    try {
      // Por id de pregunta: si hay cambios sin guardar (preguntas borradas o movidas), la posición no coincide con la guardada
      await api.valorarPregunta(examen.id, examen.preguntas_json[indice]?.id ?? indice, { util, motivo });
      onGuardado?.();
    } catch (err) {
      ponerValoracion(anterior);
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
      const { preguntas_json: guardadas } = await api.actualizarPreguntas(examen.id, examen.preguntas_json.map(sinClave));
      // El backend asigna ids a las opciones nuevas (4.6): se adoptan para que un segundo guardado no los cambie
      if (Array.isArray(guardadas)) setExamen((ex) => ({ ...ex, preguntas_json: guardadas }));
      notificar('¡Cambios Guardados!', 'El examen se ha actualizado correctamente.', 'exito');
      setModoEdicion(false);
      reiniciarHistorial(); // deshacer después de guardar dejaría cambios sin guardar sin aviso
      onGuardado?.();
    } catch (err) {
      notificar('Error al Guardar', err.message, 'error');
    }
  };

  return {
    examen, modoEdicion, setModoEdicion,
    abrir, cerrar,
    actualizarPregunta, actualizarOpcion, reemplazarPregunta, agregarPregunta, eliminarPregunta, guardar, valorar, adoptarVariantes,
    moverPregunta, duplicarPregunta, deshacerCambio,
    ultimoCambio: deshacer[deshacer.length - 1]?.descripcion ?? null, // para el botón "Deshacer"
  };
}

export default useEditorExamen;
