import { useEffect, useState } from 'react';
import * as api from '../api/repaso';
import { barajar } from '../utils/repaso';

/**
 * 6.2 Las tarjetas de repaso de hoy. Cada tarjeta trae sus opciones ya barajadas (`opciones`), para que
 * no cambien de lugar mientras se responde.
 * `repasar(tarjetaId, 'bien' | 'mal')` devuelve { etapa, dominada, proxima, dias, racha } (lanza error si falla);
 * `racha` (6.12) = { actual, mejor, practico_hoy } después de este repaso.
 */
export function useRepaso() {
  const [datos, setDatos] = useState(null); // { tarjetas, intervalos, pendientes, proximas, dominadas, siguiente }
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0); // recargar() la sube y se vuelven a pedir

  useEffect(() => {
    let vigente = true;
    api.tarjetasRepaso()
      .then((respuesta) => {
        if (!vigente) return;
        const tarjetas = respuesta.tarjetas.map((t) => ({ ...t, opciones: barajar(t.pregunta.opciones ?? []) }));
        setDatos({ ...respuesta, tarjetas });
        setError(null);
      })
      .catch((err) => { if (vigente) setError(err.message); });
    return () => { vigente = false; };
  }, [version]);

  const repasar = async (tarjetaId, resultado) => {
    const respuesta = await api.repasarTarjeta(tarjetaId, resultado);
    return { ...respuesta.tarjeta, racha: respuesta.racha ?? null };
  };

  /** Vuelve a pedir las tarjetas (p. ej. después de terminar, por si quedaban más de las de una sesión). */
  const recargar = () => { setDatos(null); setError(null); setVersion((v) => v + 1); };

  return { datos, error, repasar, recargar };
}

/** Solo el resumen (para el aviso del panel). null mientras carga o si falló (el aviso no se muestra). */
export function useResumenRepaso() {
  const [resumen, setResumen] = useState(null);
  useEffect(() => {
    let vigente = true;
    api.resumenRepaso()
      .then((datos) => { if (vigente) setResumen(datos); })
      .catch(() => { /* sin el aviso, el panel sigue igual */ });
    return () => { vigente = false; };
  }, []);
  return resumen;
}

export default useRepaso;
