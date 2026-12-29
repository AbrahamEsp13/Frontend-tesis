import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/clases';

/**
 * Clases del usuario en sesión (docente: las suyas; estudiante: a las que se unió).
 * Las acciones avisan con `notificar`, recargan lo necesario y devuelven true si salieron bien.
 */
export function useClases({ notificar }) {
  const [clases, setClases] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setClases(await api.listarClases());
    } catch (err) {
      setClases([]);
      notificar('No se pudieron cargar las clases', err.message, 'error');
    } finally {
      setCargando(false);
    }
  }, [notificar]);

  useEffect(() => { cargar(); }, [cargar]);

  const ejecutar = async (accion, tituloError, exito) => {
    try {
      const resultado = await accion();
      if (exito) notificar(exito.titulo, exito.mensaje ?? resultado?.mensaje, 'exito');
      return resultado ?? true;
    } catch (err) {
      notificar(tituloError, err.message, 'error');
      return false;
    }
  };

  // --- Docente ---
  const crear = async (datos) => {
    const resultado = await ejecutar(() => api.crearClase(datos), 'No se pudo crear la clase');
    if (resultado) await cargar();
    return resultado?.clase ?? null;
  };

  const eliminar = async (id) => {
    const ok = await ejecutar(() => api.eliminarClase(id), 'No se pudo eliminar la clase', {
      titulo: 'Clase eliminada', mensaje: 'Los exámenes y las calificaciones se conservan.',
    });
    if (ok) await cargar();
    return !!ok;
  };

  // --- Estudiante ---
  const unirse = async (codigo) => {
    const ok = await ejecutar(() => api.unirseAClase(codigo), 'No pudiste unirte', { titulo: '¡Listo!' });
    if (ok) await cargar();
    return !!ok;
  };

  const salir = async (id) => {
    const ok = await ejecutar(() => api.salirDeClase(id), 'No pudiste salir de la clase');
    if (ok) await cargar();
    return !!ok;
  };

  return { clases, cargando, cargar, crear, eliminar, unirse, salir };
}

/** Detalle de una clase del docente: estudiantes y cuestionarios asignados. */
export function useDetalleClase({ claseId, notificar, alCambiar }) {
  const [detalle, setDetalle] = useState(null);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    if (!claseId) return;
    setCargando(true);
    try {
      setDetalle(await api.detalleClase(claseId));
    } catch (err) {
      setDetalle(null);
      notificar('No se pudo abrir la clase', err.message, 'error');
    } finally {
      setCargando(false);
    }
  }, [claseId, notificar]);

  useEffect(() => { cargar(); }, [cargar]);

  const ejecutar = async (accion, tituloError) => {
    try {
      const resultado = await accion();
      await cargar();
      alCambiar?.(); // los conteos de la lista de clases cambian
      return resultado ?? true;
    } catch (err) {
      notificar(tituloError, err.message, 'error');
      return false;
    }
  };

  const asignar = (cuestionarioId) =>
    ejecutar(() => api.asignarCuestionario(claseId, cuestionarioId), 'No se pudo asignar el examen');
  const quitarExamen = (cuestionarioId) =>
    ejecutar(() => api.quitarCuestionario(claseId, cuestionarioId), 'No se pudo quitar el examen');
  const quitarEstudiante = (estudianteId) =>
    ejecutar(() => api.quitarEstudiante(claseId, estudianteId), 'No se pudo quitar al estudiante');
  const regenerarCodigo = () =>
    ejecutar(() => api.regenerarCodigo(claseId), 'No se pudo generar un código nuevo');
  const editar = (datos) =>
    ejecutar(() => api.editarClase(claseId, datos), 'No se pudo guardar la clase');
  // 5.13: números de lista (los lee la calificación con foto)
  const cambiarNumero = (estudianteId, numero) =>
    ejecutar(() => api.cambiarNumerosLista(claseId, { [estudianteId]: numero }), 'No se pudo cambiar el número de lista');
  const numerarAlfabeticamente = () =>
    ejecutar(() => api.numerarAlfabeticamente(claseId), 'No se pudo numerar la lista');

  // 6.10: ajustes por alumno
  const guardarAjustes = (estudianteId, ajustes) =>
    ejecutar(() => api.guardarAjustes(claseId, estudianteId, ajustes), 'No se pudieron guardar los ajustes');

  return { detalle, cargando, asignar, quitarExamen, quitarEstudiante, regenerarCodigo, editar, cambiarNumero, numerarAlfabeticamente, guardarAjustes };
}

export default useClases;
