import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/formatos';

/** Formatos de impresión del docente (4.5): lista y operaciones. Cada operación lanza ApiError si falla. */
export function useFormatos() {
  const [formatos, setFormatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setFormatos(await api.listarFormatos());
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  /** Crea o actualiza; devuelve el formato guardado. */
  const guardar = async (formato) => {
    const guardado = formato.id ? await api.actualizarFormato(formato.id, formato) : await api.crearFormato(formato);
    await cargar(); // el predeterminado pudo cambiar en otros formatos
    return guardado;
  };

  const duplicar = async (id) => {
    await api.duplicarFormato(id);
    await cargar();
  };

  const eliminar = async (id) => {
    await api.eliminarFormato(id);
    setFormatos((lista) => lista.filter((f) => f.id !== id));
  };

  return { formatos, cargando, error, recargar: cargar, guardar, duplicar, eliminar };
}

export default useFormatos;
