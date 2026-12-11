import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/cuestionarios';
import { agruparPorExamen } from '../utils/estadisticas';

/**
 * Intentos del estudiante en sesión, y su resumen por examen:
 * porExamen = [{ cuestionarioId, nombre, materia, intentos (más reciente primero), mejor, ultimo }].
 */
export function useMisResultados() {
  const [intentos, setIntentos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setIntentos(await api.misIntentos());
    } catch (err) {
      setIntentos([]);
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  return { intentos, porExamen: agruparPorExamen(intentos), cargando, error, recargar: cargar };
}

/** Revisión de un intento: { intento, examen } o null mientras carga. */
export function useRevisionIntento(intentoId) {
  // Se guarda junto con el id al que corresponde: al cambiar de intento, lo anterior
  // deja de mostrarse sin tener que limpiar el estado dentro del efecto.
  const [estado, setEstado] = useState({ id: null, revision: null, error: null });
  const [version, setVersion] = useState(0); // recargar(): vuelve a pedir la revisión (p. ej. tras resolver una solicitud, 6.8)

  useEffect(() => {
    let vigente = true;
    api.revisarIntento(intentoId)
      .then((revision) => { if (vigente) setEstado({ id: intentoId, revision, error: null }); })
      .catch((err) => { if (vigente) setEstado({ id: intentoId, revision: null, error: err.message }); });
    return () => { vigente = false; };
  }, [intentoId, version]);

  /** Reemplaza el intento (p. ej. después de que el docente corrige una respuesta corta). */
  const actualizarIntento = (intento) =>
    setEstado((previo) => (previo.revision ? { ...previo, revision: { ...previo.revision, intento } } : previo));

  const actual = estado.id === intentoId;
  return {
    revision: actual ? estado.revision : null, error: actual ? estado.error : null, actualizarIntento,
    recargar: () => setVersion((v) => v + 1),
  };
}

export default useMisResultados;
