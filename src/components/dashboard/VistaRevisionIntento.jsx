import React from 'react';
import { APROBATORIA, formatearFecha, formatearTiempo, erroresConSeguridad } from '../../utils/estadisticas';
import { puntosDePregunta } from '../../utils/calificar';
import FuenteDocumento from '../ui/FuenteDocumento';
import { EtiquetaSeguridad } from '../ui/SeguridadRespuesta';
import ReportarPregunta from './ReportarPregunta';

const tarjeta = 'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors';

/**
 * Revisión de solo lectura de un intento entregado: respuestas elegidas, clave y retroalimentación.
 * `reportar(intentoId, { pregunta, motivo, comentario })`: solo el estudiante (muestra "Reportar pregunta").
 */
function VistaRevisionIntento({ revision, error, volver, textoVolver, reportar }) {
  if (error) {
    return (
      <div className={`${tarjeta} p-10 text-center`}>
        <p className="text-red-600 dark:text-red-400 font-bold mb-6">{error}</p>
        <button onClick={volver} className="py-2.5 px-5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl font-bold cursor-pointer border-none outline-none">{textoVolver}</button>
      </div>
    );
  }
  if (!revision) {
    return (
      <div className={`${tarjeta} flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20`}>
        <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando revisión...
      </div>
    );
  }

  const { intento, examen } = revision;
  const preguntas = examen.preguntas_json;
  const aciertos = preguntas.filter((p, i) => intento.respuestas[String(i)] === p.respuesta_correcta).length;
  const aprobado = intento.calificacion >= APROBATORIA;
  const indicoSeguridad = Object.keys(intento.seguridad || {}).length > 0;
  const erroresSeguros = erroresConSeguridad(preguntas, intento);

  return (
    <div className="max-w-4xl mx-auto">
      {/* RESUMEN */}
      <div className={`${tarjeta} p-6 mb-6`}>
        <button onClick={volver} className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-blue-600 bg-transparent border-none cursor-pointer outline-none p-0 mb-3">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span> {textoVolver}
        </button>
        <div className="flex flex-wrap justify-between items-start gap-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">{examen.nombre_examen}</h2>
            <p className="text-gray-500 dark:text-gray-400">{examen.materia || 'Materia General'} · Entregado el {formatearFecha(intento.fecha)}</p>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <div className={`text-5xl font-black ${aprobado ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{intento.calificacion.toFixed(1)}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Calificación</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{aciertos}/{preguntas.length}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Aciertos</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{formatearTiempo(intento.tiempo_segundos)}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Tiempo</div>
            </div>
            {indicoSeguridad && (
              <div title="Respuestas incorrectas que marcaste como seguras">
                <div className={`text-2xl font-bold mt-2 ${erroresSeguros ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>{erroresSeguros}</div>
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Errores con seguridad</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PREGUNTAS */}
      <div className="space-y-5 pb-16">
        {preguntas.map((pregunta, indice) => {
          const elegida = intento.respuestas[String(indice)];
          const acerto = elegida === pregunta.respuesta_correcta;
          return (
            <div key={indice} className={`${tarjeta} p-6 border-l-4 ${acerto ? 'border-l-green-500' : 'border-l-red-500'}`}>
              <div className="flex justify-between gap-4 mb-4">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  <span className="text-blue-600 dark:text-blue-400 mr-2">{indice + 1}.</span>{pregunta.pregunta}
                </h3>
                <span className={`flex items-center gap-1 text-sm font-bold whitespace-nowrap ${acerto ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  <span className="material-symbols-outlined text-[18px]">{acerto ? 'check_circle' : 'cancel'}</span>
                  {acerto ? `+${puntosDePregunta(pregunta)}` : '0'} / {puntosDePregunta(pregunta)} pts
                </span>
              </div>

              <ul className="space-y-2">
                {pregunta.opciones.map((opcion, i) => {
                  const esCorrecta = opcion === pregunta.respuesta_correcta;
                  const esElegida = opcion === elegida;
                  const estilo = esCorrecta
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-bold'
                    : esElegida
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300'
                      : 'border-gray-100 dark:border-gray-700 text-gray-500 dark:text-gray-400';
                  return (
                    <li key={i} className={`flex items-center gap-3 p-3 rounded-xl border-2 ${estilo}`}>
                      <span className="material-symbols-outlined text-[20px]">
                        {esCorrecta ? 'check_circle' : esElegida ? 'cancel' : 'radio_button_unchecked'}
                      </span>
                      <span className="flex-1">{opcion}</span>
                      {esElegida && <span className="text-xs font-bold uppercase tracking-wider">Tu respuesta</span>}
                    </li>
                  );
                })}
              </ul>
              {elegida === undefined && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">No respondiste esta pregunta.</p>
              )}
              <div className="mt-3 empty:hidden">
                <EtiquetaSeguridad valor={intento.seguridad?.[String(indice)]} acerto={acerto} />
              </div>

              {pregunta.justificacion_pedagogica && (
                <div className="mt-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-100 dark:border-yellow-800/50">
                  <h4 className="flex items-center gap-2 font-bold text-yellow-800 dark:text-yellow-300 mb-1 text-sm">
                    <span className="material-symbols-outlined text-[18px]">lightbulb</span> Retroalimentación
                  </h4>
                  <p className="text-sm text-yellow-900 dark:text-yellow-200 leading-relaxed">{pregunta.justificacion_pedagogica}</p>
                </div>
              )}
              <FuenteDocumento fuente={pregunta.fuente} fallo={!acerto} className="mt-3" />
              {reportar && (
                <div className="mt-3">
                  <ReportarPregunta
                    yaReportada={revision.preguntas_reportadas?.includes(indice)}
                    enviar={(datos) => reportar(intento.id, { pregunta: indice, ...datos })}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default VistaRevisionIntento;
