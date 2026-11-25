import { useRef, useState } from 'react';
import * as api from '../api/cuestionarios';

/**
 * Intento del estudiante: respuestas en curso y, al entregar, el resultado calificado por el backend.
 * resultado = { intento, respuestas_correctas, justificaciones, fuentes } (null mientras no se entregue).
 * seguridad = { [índice]: true (seguro) | false (adivinando) }: opcional, no cambia la calificación.
 */
export function useIntentoExamen() {
  const [respuestas, setRespuestas] = useState({});
  const [seguridad, setSeguridad] = useState({});
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const inicio = useRef(0);

  const terminado = resultado !== null;

  // Siempre crea un objeto nuevo: VistaExamen reinicia el cronómetro al ver respuestas vacías nuevas.
  const reiniciar = () => {
    setRespuestas({});
    setSeguridad({});
    setResultado(null);
    inicio.current = Date.now();
  };

  const seleccionar = (indicePregunta, opcion) => {
    if (terminado || enviando) return;
    setRespuestas((previas) => ({ ...previas, [indicePregunta]: opcion }));
  };

  /** Marca "seguro" (true) o "adivinando" (false); volver a pulsar la misma opción la desmarca. */
  const marcarSeguridad = (indicePregunta, valor) => {
    if (terminado || enviando) return;
    setSeguridad((previa) => {
      const nueva = { ...previa };
      if (nueva[indicePregunta] === valor) delete nueva[indicePregunta];
      else nueva[indicePregunta] = valor;
      return nueva;
    });
  };

  /** Envía el intento al backend. Lanza ApiError si falla (las respuestas se conservan para reintentar). */
  const entregar = async (examenId) => {
    if (enviando || terminado) return;
    setEnviando(true);
    try {
      const tiempoSegundos = Math.round((Date.now() - inicio.current) / 1000);
      setResultado(await api.entregarIntento(examenId, { respuestas, tiempoSegundos, seguridad }));
    } finally {
      setEnviando(false);
    }
  };

  return { respuestas, seguridad, resultado, terminado, enviando, seleccionar, marcarSeguridad, entregar, reiniciar };
}

export default useIntentoExamen;
