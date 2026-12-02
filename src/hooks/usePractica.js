import { useEffect, useState } from 'react';
import * as api from '../api/practicas';

/**
 * Una práctica adaptativa: { practica, nombreExamen, restantes } o null mientras carga.
 * `terminar(respuestas)` guarda las respuestas al final (si falla, la práctica sigue en pantalla).
 */
export function usePractica(practicaId) {
  // Se guarda junto con el id al que corresponde (ver useRevisionIntento).
  const [estado, setEstado] = useState({ id: null, datos: null, error: null });

  useEffect(() => {
    let vigente = true;
    api.obtenerPractica(practicaId)
      .then((datos) => { if (vigente) setEstado({ id: practicaId, datos, error: null }); })
      .catch((err) => { if (vigente) setEstado({ id: practicaId, datos: null, error: err.message }); });
    return () => { vigente = false; };
  }, [practicaId]);

  const terminar = async (respuestas) => {
    const { practica } = await api.terminarPractica(practicaId, respuestas);
    setEstado((previo) => (previo.id === practicaId ? { ...previo, datos: { ...previo.datos, practica } } : previo));
  };

  /** 4.2: califica la respuesta corta de la pregunta `indice`. Devuelve { texto, puntaje, comentario, estado }. */
  const corregirCorta = async (indice, respuesta) => {
    const { correccion } = await api.corregirCortaPractica(practicaId, indice, respuesta);
    return correccion;
  };

  const actual = estado.id === practicaId;
  return { datos: actual ? estado.datos : null, error: actual ? estado.error : null, terminar, corregirCorta };
}

export default usePractica;
