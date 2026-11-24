import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/cuestionarios';

/** Intentos de los estudiantes en un cuestionario del docente, y las clases a las que está asignado. */
export function useResultados(cuestionarioId) {
  const [intentos, setIntentos] = useState([]);
  const [clases, setClases] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const resultado = await api.listarIntentos(cuestionarioId);
      setIntentos(resultado.intentos);
      setClases(resultado.clases);
    } catch (err) {
      setIntentos([]);
      setClases([]);
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [cuestionarioId]);

  useEffect(() => { cargar(); }, [cargar]);

  return { intentos, clases, cargando, error, recargar: cargar };
}

export default useResultados;
