import { useEffect, useRef, useState } from 'react';
import * as api from '../api/cuestionarios';

const ESPERA_GUARDADO_MS = 1500;   // tras el último cambio
const ESPERA_REINTENTO_MS = 5000;  // si falló (p. ej. sin conexión)

/** Índice original de la pregunta que se muestra en la posición `posicion` (2.6: el orden puede cambiar). */
const indiceOriginal = (preguntas, posicion) => String(preguntas[Number(posicion)]?.indice_original ?? posicion);

/**
 * Las respuestas se eligen por texto (así las compara la interfaz), pero se envían como el id
 * estable de la opción (4.6) y con el índice ORIGINAL de la pregunta (2.6). Si el examen no trae ids
 * (datos antiguos), se envía el texto.
 */
export function respuestasConIds(preguntas, respuestas) {
  return Object.fromEntries(Object.entries(respuestas).map(([posicion, texto]) => {
    const pregunta = preguntas[Number(posicion)];
    const opcion = pregunta?.opciones?.indexOf(texto) ?? -1;
    return [indiceOriginal(preguntas, posicion), pregunta?.ids_opciones?.[opcion] ?? texto];
  }));
}

/** { posición mostrada: valor } -> { índice original: valor } (para la seguridad marcada). */
const aIndicesOriginales = (preguntas, valores) =>
  Object.fromEntries(Object.entries(valores).map(([posicion, valor]) => [indiceOriginal(preguntas, posicion), valor]));

/** { índice original: valor } -> { posición mostrada: valor } (para recuperar el borrador). */
function aPosiciones(preguntas, valores = {}) {
  const posicionDe = Object.fromEntries(preguntas.map((p, posicion) => [String(p.indice_original ?? posicion), posicion]));
  return Object.fromEntries(Object.entries(valores)
    .filter(([original]) => posicionDe[original] !== undefined)
    .map(([original, valor]) => [posicionDe[original], valor]));
}

/**
 * Intento del estudiante: respuestas en curso y, al entregar, el resultado calificado por el backend.
 * resultado = { intento, respuestas_visibles, respuestas_correctas, justificaciones, fuentes, configuracion }
 *   (null mientras no se entregue; sin clave cuando el docente no muestra las respuestas).
 * seguridad = { [índice]: true (seguro) | false (adivinando) }: opcional, no cambia la calificación.
 * inicio = { inicio_id, segundos_restantes, borrador, ... } que registró el servidor al iniciar (4.1), o null (docente).
 *
 * Borrador: con un inicio, las respuestas se guardan solas en el servidor unos segundos después de
 * cada cambio y al cerrar o recargar la pestaña. Al retomar, `reiniciar(inicio)` las recupera.
 * estadoGuardado: null | 'pendiente' | 'guardando' | 'guardado' | 'error'.
 */
export function useIntentoExamen() {
  const [respuestas, setRespuestas] = useState({});
  const [seguridad, setSeguridad] = useState({});
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [inicio, setInicio] = useState(null);
  const [estadoGuardado, setEstadoGuardado] = useState(null);
  const [reintento, setReintento] = useState(0);
  const momentoInicio = useRef(0);
  const momentoRecibido = useRef(0); // cuándo llegó `inicio` (su segundos_restantes se cuenta desde ahí)
  const preguntas = useRef([]);
  const pendiente = useRef(false); // hay cambios del estudiante sin guardar
  const ultimo = useRef({ inicio: null, respuestas: {}, seguridad: {}, terminado: false });

  const terminado = resultado !== null;

  useEffect(() => {
    ultimo.current = { inicio, respuestas, seguridad, terminado };
  });

  // Siempre crea un objeto nuevo: VistaExamen reinicia el cronómetro al ver respuestas vacías nuevas.
  const reiniciar = (nuevoInicio = null, preguntasExamen = []) => {
    // El borrador viene con índices originales; la interfaz trabaja con posiciones (2.6)
    setRespuestas(aPosiciones(preguntasExamen, nuevoInicio?.borrador?.respuestas));
    setSeguridad(aPosiciones(preguntasExamen, nuevoInicio?.borrador?.seguridad));
    setResultado(null);
    setInicio(nuevoInicio);
    setEstadoGuardado(nuevoInicio?.borrador ? 'guardado' : null);
    preguntas.current = preguntasExamen;
    pendiente.current = false;
    momentoInicio.current = Date.now() - (nuevoInicio?.segundos_transcurridos ?? 0) * 1000;
    momentoRecibido.current = Date.now();
  };

  /**
   * 6.10: si el servidor le da más tiempo del que cuenta el navegador (el docente le subió el tiempo
   * extra mientras responde), se alarga la cuenta regresiva. Nunca se acorta desde aquí.
   */
  const ajustarTiempo = (inicioId, segundosServidor) => {
    if (segundosServidor == null) return;
    setInicio((actual) => {
      if (!actual || actual.inicio_id !== inicioId || actual.segundos_restantes == null) return actual;
      const segundosNavegador = actual.segundos_restantes - (Date.now() - momentoRecibido.current) / 1000;
      const diferencia = Math.round(segundosServidor - segundosNavegador);
      return diferencia >= 5 ? { ...actual, segundos_restantes: actual.segundos_restantes + diferencia } : actual;
    });
  };

  /** Envía el borrador más reciente. keepalive: al cerrar la pestaña. */
  const guardarBorrador = async ({ keepalive = false } = {}) => {
    const actual = ultimo.current;
    if (!actual.inicio || actual.terminado || !pendiente.current) return;
    pendiente.current = false;
    if (!keepalive) setEstadoGuardado('guardando');
    try {
      const guardado = await api.guardarBorrador(actual.inicio.inicio_id, {
        respuestas: respuestasConIds(preguntas.current, actual.respuestas),
        seguridad: aIndicesOriginales(preguntas.current, actual.seguridad),
      }, { keepalive });
      if (!keepalive) ajustarTiempo(actual.inicio.inicio_id, guardado?.segundos_restantes);
      if (!keepalive && !pendiente.current) setEstadoGuardado('guardado');
    } catch (err) {
      if (keepalive) return;
      if (err.status === 409) { // ya entregado o se acabó el tiempo: no tiene caso reintentar
        setEstadoGuardado(null);
        return;
      }
      pendiente.current = true;
      setEstadoGuardado('error');
      setTimeout(() => setReintento((n) => n + 1), ESPERA_REINTENTO_MS);
    }
  };

  // Guardado automático tras cada cambio (con espera, para no enviar una petición por clic)
  const guardarRef = useRef(guardarBorrador);
  useEffect(() => { guardarRef.current = guardarBorrador; });
  useEffect(() => {
    if (!pendiente.current) return undefined;
    const temporizador = setTimeout(() => guardarRef.current(), ESPERA_GUARDADO_MS);
    return () => clearTimeout(temporizador);
  }, [respuestas, seguridad, reintento]);

  // Al cerrar, recargar o cambiar de pestaña: guardar lo pendiente sin esperar
  useEffect(() => {
    const alSalir = () => guardarRef.current({ keepalive: true });
    const alOcultar = () => { if (document.visibilityState === 'hidden') alSalir(); };
    window.addEventListener('pagehide', alSalir);
    document.addEventListener('visibilitychange', alOcultar);
    return () => {
      window.removeEventListener('pagehide', alSalir);
      document.removeEventListener('visibilitychange', alOcultar);
    };
  }, []);

  const marcarCambio = () => {
    if (!inicio) return;
    pendiente.current = true;
    setEstadoGuardado('pendiente');
  };

  const seleccionar = (indicePregunta, opcion) => {
    if (terminado || enviando) return;
    marcarCambio();
    setRespuestas((previas) => ({ ...previas, [indicePregunta]: opcion }));
  };

  /** Marca "seguro" (true) o "adivinando" (false); volver a pulsar la misma opción la desmarca. */
  const marcarSeguridad = (indicePregunta, valor) => {
    if (terminado || enviando) return;
    marcarCambio();
    setSeguridad((previa) => {
      const nueva = { ...previa };
      if (nueva[indicePregunta] === valor) delete nueva[indicePregunta];
      else nueva[indicePregunta] = valor;
      return nueva;
    });
  };

  /** Envía el intento al backend. Lanza ApiError si falla (las respuestas se conservan para reintentar). */
  const entregar = async (examen) => {
    if (enviando || terminado) return;
    setEnviando(true);
    try {
      const tiempoSegundos = Math.round((Date.now() - momentoInicio.current) / 1000);
      setResultado(await api.entregarIntento(examen.id, {
        respuestas: respuestasConIds(examen.preguntas_json, respuestas),
        tiempoSegundos,
        seguridad: aIndicesOriginales(examen.preguntas_json, seguridad),
        inicioId: inicio?.inicio_id ?? null,
      }));
      pendiente.current = false;
      setEstadoGuardado(null);
    } finally {
      setEnviando(false);
    }
  };

  return {
    respuestas, seguridad, resultado, terminado, enviando, inicio, estadoGuardado,
    seleccionar, marcarSeguridad, entregar, reiniciar,
  };
}

export default useIntentoExamen;
