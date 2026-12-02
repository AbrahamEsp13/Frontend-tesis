import { useState, useCallback } from 'react';
import * as api from '../api/cuestionarios';

/**
 * Lista de cuestionarios del usuario y las acciones sobre ellos.
 * Docente: sus exámenes. Estudiante: los publicados (el backend lo decide por el token).
 * Cada acción recarga la lista, avisa con `notificar` y devuelve true si salió bien.
 */
export function useHistorial({ usuarioId, notificar }) {
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [cargado, setCargado] = useState(false); // true tras la primera carga (con éxito o no)

  // silencioso: recarga en segundo plano, sin mostrar "cargando" (p. ej. al llegar una notificación)
  const cargar = useCallback(async ({ silencioso = false } = {}) => {
    if (!usuarioId) return;
    if (!silencioso) setCargando(true);
    try {
      setLista(await api.listarCuestionarios());
    } catch {
      setLista([]);
    } finally {
      setCargando(false);
      setCargado(true);
    }
  }, [usuarioId]); // se recarga si cambia el usuario en sesión

  const ejecutar = async (accion, { exito, tituloError }) => {
    try {
      await accion();
      cargar();
      if (exito) notificar(exito.titulo, exito.mensaje, 'exito');
      return true;
    } catch (err) {
      notificar(tituloError, err.message, 'error');
      return false;
    }
  };

  const publicar = (id, claseIds) => ejecutar(() => api.publicarCuestionario(id, claseIds), {
    exito: claseIds && {
      titulo: 'Evaluación publicada',
      mensaje: claseIds.length === 1
        ? 'Los estudiantes de la clase elegida ya pueden responderla.'
        : `Los estudiantes de las ${claseIds.length} clases elegidas ya pueden responderla.`,
    },
    tituloError: 'No se pudo publicar',
  });

  const despublicar = (id) => ejecutar(() => api.despublicarCuestionario(id), {
    tituloError: 'No se pudo ocultar',
  });

  const eliminar = (id) => ejecutar(() => api.eliminarCuestionario(id), {
    exito: { titulo: 'Examen Eliminado', mensaje: 'El examen fue borrado permanentemente de tu historial.' },
    tituloError: 'No se pudo eliminar el examen',
  });

  const compartir = (id, datos, yaCompartido = false) => ejecutar(() => api.compartirCuestionario(id, datos), {
    exito: yaCompartido
      ? { titulo: 'Datos actualizados', mensaje: 'Los cambios ya se ven en la Comunidad.' }
      : { titulo: 'Examen compartido', mensaje: 'Otros docentes ya pueden verlo, valorarlo y guardar una copia.' },
    tituloError: 'No se pudo compartir en la comunidad',
  });

  const dejarDeCompartir = (id) => ejecutar(() => api.dejarDeCompartir(id), {
    exito: { titulo: 'Retirado de la Comunidad', mensaje: 'Ya no aparece para otros docentes. Las copias que hicieron se conservan.' },
    tituloError: 'No se pudo retirar de la comunidad',
  });

  const clonar = (cuestionario) => ejecutar(() => api.clonarCuestionario(cuestionario.id), {
    exito: { titulo: 'Copia guardada', mensaje: 'Está en tu historial con el sufijo (Copia), como borrador. Puedes editarla libremente.' },
    tituloError: 'Error al clonar',
  });

  return { lista, cargando, cargado, cargar, publicar, despublicar, eliminar, compartir, dejarDeCompartir, clonar };
}

export default useHistorial;
