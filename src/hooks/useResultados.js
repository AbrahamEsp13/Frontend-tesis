import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/cuestionarios';

/** Intentos de los estudiantes en un cuestionario del docente, las clases a las que está asignado y los reportes de preguntas. */
export function useResultados(cuestionarioId) {
  const [intentos, setIntentos] = useState([]);
  const [clases, setClases] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [practicas, setPracticas] = useState({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const resultado = await api.listarIntentos(cuestionarioId);
      setIntentos(resultado.intentos);
      setClases(resultado.clases);
      setReportes(resultado.reportes);
      setPracticas(resultado.practicas);
    } catch (err) {
      setIntentos([]);
      setClases([]);
      setReportes([]);
      setPracticas({});
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [cuestionarioId]);

  useEffect(() => { cargar(); }, [cargar]);

  /** Quita el reporte de la lista; devuelve el mensaje de error o null. */
  const descartarReporte = async (reporteId) => {
    try {
      await api.descartarReporte(cuestionarioId, reporteId);
      setReportes((lista) => lista.filter((r) => r.id !== reporteId));
      return null;
    } catch (err) {
      return err.message;
    }
  };

  return { intentos, clases, reportes, practicas, cargando, error, recargar: cargar, descartarReporte };
}

export default useResultados;
