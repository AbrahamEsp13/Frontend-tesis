import React, { useEffect, useRef, useState } from 'react';
import FuenteDocumento from '../ui/FuenteDocumento';
import BotonPracticar from '../ui/BotonPracticar';

const tarjeta = 'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors';

/** El estudiante está escribiendo o hay un diálogo abierto: los atajos no deben actuar. */
const atajosBloqueados = (evento) =>
  ['INPUT', 'TEXTAREA', 'SELECT'].includes(evento.target?.tagName) || !!document.querySelector('[role="dialog"]');

/**
 * Práctica adaptativa (2.3): una pregunta a la vez, con la corrección y la retroalimentación al
 * instante. No tiene calificación; al terminar se guardan las respuestas y se muestra un resumen.
 * Teclado: 1 a 4 eligen la opción; Enter pasa a la siguiente.
 */
function VistaPractica({ datos, error, terminar, volver }) {
  const [actual, setActual] = useState(0);
  const [respuestas, setRespuestas] = useState({});
  const [errorGuardado, setErrorGuardado] = useState(null);
  const titulo = useRef(null);

  const practica = datos?.practica;
  const preguntas = practica?.preguntas_json ?? [];
  const terminada = !!practica?.fecha_terminada;
  // Una práctica ya terminada (p. ej. al volver a abrirla) muestra sus respuestas guardadas.
  const respuestasMostradas = terminada ? (practica.respuestas || {}) : respuestas;
  const pregunta = preguntas[actual];
  const elegida = respuestas[String(actual)];
  const respondida = elegida !== undefined;
  const esUltima = actual === preguntas.length - 1;

  const elegir = (opcion) => {
    if (terminada || respondida) return;
    setRespuestas((previas) => ({ ...previas, [String(actual)]: opcion }));
  };

  const finalizar = async () => {
    setErrorGuardado(null);
    try {
      await terminar(respuestas);
    } catch (err) {
      setErrorGuardado(err.message);
    }
  };

  const siguiente = () => {
    if (!respondida) return;
    if (esUltima) finalizar();
    else setActual((i) => i + 1);
  };

  // Atajos de teclado mientras se responde
  const manejar = useRef(null);
  useEffect(() => {
    manejar.current = (evento) => {
      if (terminada || !pregunta || evento.ctrlKey || evento.metaKey || evento.altKey || atajosBloqueados(evento)) return;
      const numero = Number(evento.key);
      if (Number.isInteger(numero) && numero >= 1 && numero <= pregunta.opciones.length) {
        evento.preventDefault();
        elegir(pregunta.opciones[numero - 1]);
      } else if (evento.key === 'Enter' && respondida && evento.target?.tagName !== 'BUTTON') {
        evento.preventDefault();
        siguiente();
      }
    };
  });
  useEffect(() => {
    const escuchar = (evento) => manejar.current?.(evento);
    document.addEventListener('keydown', escuchar);
    return () => document.removeEventListener('keydown', escuchar);
  }, []);

  // Al cambiar de pregunta o terminar, el foco vuelve al encabezado (lector de pantalla y teclado)
  useEffect(() => { titulo.current?.focus(); }, [actual, terminada]);

  if (error) {
    return (
      <div className={`${tarjeta} max-w-3xl mx-auto p-10 text-center`}>
        <p className="text-red-600 dark:text-red-400 font-bold mb-6">{error}</p>
        <button onClick={() => volver()} className="py-2.5 px-5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl font-bold cursor-pointer border-none outline-none">Mis resultados</button>
      </div>
    );
  }
  if (!datos) {
    return (
      <div className={`${tarjeta} max-w-3xl mx-auto flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20`}>
        <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando práctica...
      </div>
    );
  }

  const encabezado = (
    <div className="mb-6">
      <button onClick={() => volver(practica.intento_id)} className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-blue-600 bg-transparent border-none cursor-pointer outline-none p-0 mb-3">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span> Revisión del intento
      </button>
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">model_training</span> Práctica sin calificación
      </p>
      <h2 ref={titulo} tabIndex={-1} className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1 outline-none">
        {terminada ? 'Resumen de tu práctica' : `Pregunta ${actual + 1} de ${preguntas.length}`}
      </h2>
      <p className="text-gray-500 dark:text-gray-400 mt-1">
        {datos.nombre_examen ? `${datos.nombre_examen} · ` : ''}Preguntas nuevas sobre lo que fallaste.
      </p>
    </div>
  );

  // ---------- RESUMEN ----------
  if (terminada) {
    const aciertos = practica.aciertos ?? 0;
    return (
      <div className="max-w-3xl mx-auto pb-16">
        {encabezado}
        <div className={`${tarjeta} p-6 sm:p-8 mb-6`}>
          <p className="text-4xl font-black text-gray-900 dark:text-white">{aciertos} <span className="text-xl text-gray-400">de {preguntas.length}</span></p>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            {aciertos === preguntas.length
              ? 'Las respondiste todas bien: ya dominas lo que habías fallado.'
              : 'Repasa la retroalimentación de las que fallaste y, si quieres, genera otra práctica.'}
          </p>
          <div className="flex flex-wrap items-start gap-4 mt-6">
            <button onClick={() => volver(practica.intento_id)} className="py-2.5 px-5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 rounded-xl font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400 border border-gray-200 dark:border-gray-600">
              Volver a la revisión
            </button>
            {aciertos < preguntas.length && <BotonPracticar intentoId={practica.intento_id} />}
          </div>
        </div>

        <ol className="space-y-3">
          {preguntas.map((p, i) => {
            const respuesta = respuestasMostradas[String(i)];
            const acerto = respuesta === p.respuesta_correcta;
            return (
              <li key={i} className={`${tarjeta} p-5 border-l-4 ${acerto ? 'border-l-green-500' : 'border-l-red-500'}`}>
                <p className="flex items-start gap-2 font-bold text-gray-900 dark:text-white">
                  <span className={`material-symbols-outlined text-[20px] ${acerto ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`} aria-hidden="true">
                    {acerto ? 'check_circle' : 'cancel'}
                  </span>
                  <span><span className="sr-only">{acerto ? 'Correcta: ' : 'Incorrecta: '}</span>{p.pregunta}</span>
                </p>
                {!acerto && (
                  <div className="mt-3 sm:pl-7 space-y-3">
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {respuesta ? <>Elegiste: <span className="font-bold">{respuesta}</span>. </> : null}
                      Correcta: <span className="font-bold text-green-700 dark:text-green-400">{p.respuesta_correcta}</span>
                    </p>
                    {p.justificacion_pedagogica && <p className="text-sm text-yellow-900 dark:text-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3">{p.justificacion_pedagogica}</p>}
                    <FuenteDocumento fuente={p.fuente} fallo />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // ---------- PREGUNTA ACTUAL ----------
  const acerto = elegida === pregunta.respuesta_correcta;
  return (
    <div className="max-w-3xl mx-auto pb-16">
      {encabezado}

      {/* Progreso */}
      <div className="flex gap-1.5 mb-6" aria-hidden="true">
        {preguntas.map((p, i) => {
          const r = respuestas[String(i)];
          const color = r === undefined ? (i === actual ? 'bg-purple-300 dark:bg-purple-700' : 'bg-gray-200 dark:bg-gray-700')
            : r === p.respuesta_correcta ? 'bg-green-500' : 'bg-red-500';
          return <span key={i} className={`h-2 flex-1 rounded-full ${color}`}></span>;
        })}
      </div>

      <section className={`${tarjeta} p-6 sm:p-8`} aria-labelledby="enunciado-practica">
        <h3 id="enunciado-practica" className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-6">{pregunta.pregunta}</h3>

        <div role="radiogroup" aria-labelledby="enunciado-practica" className="space-y-3">
          {pregunta.opciones.map((opcion, i) => {
            const esElegida = opcion === elegida;
            const esCorrecta = opcion === pregunta.respuesta_correcta;
            let estilo = 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50';
            if (respondida) {
              estilo = esCorrecta
                ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-bold'
                : esElegida
                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300'
                  : 'border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 opacity-60';
            }
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={esElegida}
                aria-disabled={respondida || undefined}
                onClick={() => elegir(opcion)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${respondida ? 'cursor-default' : 'cursor-pointer'} ${estilo}`}
              >
                <span aria-hidden="true" className="hidden md:inline-flex w-6 h-6 shrink-0 items-center justify-center rounded-md border border-gray-200 dark:border-gray-600 text-xs font-bold text-gray-500 dark:text-gray-400">
                  {i + 1}
                </span>
                <span className="flex-1 text-gray-800 dark:text-gray-100">{opcion}</span>
                {respondida && (esCorrecta || esElegida) && (
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{esCorrecta ? 'check_circle' : 'cancel'}</span>
                )}
                {respondida && (esCorrecta || esElegida) && (
                  <span className="sr-only">{esCorrecta && esElegida ? ' (tu respuesta, correcta)' : esCorrecta ? ' (respuesta correcta)' : ' (tu respuesta, incorrecta)'}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Corrección inmediata */}
        {respondida && (
          <div className="mt-6 space-y-4" aria-live="polite">
            <p className={`flex items-center gap-2 font-bold ${acerto ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
              <span className="material-symbols-outlined" aria-hidden="true">{acerto ? 'task_alt' : 'error'}</span>
              {acerto ? '¡Correcto!' : 'No es correcta.'}
            </p>
            {pregunta.justificacion_pedagogica && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-100 dark:border-yellow-800/50">
                <h4 className="flex items-center gap-2 font-bold text-yellow-800 dark:text-yellow-300 mb-1 text-sm">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lightbulb</span> Retroalimentación
                </h4>
                <p className="text-sm text-yellow-900 dark:text-yellow-200 leading-relaxed">{pregunta.justificacion_pedagogica}</p>
              </div>
            )}
            <FuenteDocumento fuente={pregunta.fuente} fallo={!acerto} />
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6">
        <p className="hidden md:block text-xs text-gray-500 dark:text-gray-400">
          Atajos: <kbd className="font-mono font-bold">1</kbd>–<kbd className="font-mono font-bold">{pregunta.opciones.length}</kbd> eligen;
          {' '}<kbd className="font-mono font-bold">Enter</kbd> continúa.
        </p>
        <div className="flex flex-col items-end gap-1 ml-auto">
          <button
            type="button"
            onClick={siguiente}
            disabled={!respondida}
            className="flex items-center gap-2 py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {esUltima ? 'Ver resumen' : 'Siguiente'}
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{esUltima ? 'flag' : 'arrow_forward'}</span>
          </button>
          {errorGuardado && <p className="text-xs font-bold text-red-600 dark:text-red-400">{errorGuardado} Intenta de nuevo.</p>}
        </div>
      </div>
    </div>
  );
}

export default VistaPractica;
