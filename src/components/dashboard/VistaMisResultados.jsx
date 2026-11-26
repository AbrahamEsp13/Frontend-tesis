import React from 'react';
import { APROBATORIA, formatearFecha, formatearTiempo } from '../../utils/estadisticas';

const tarjeta = 'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors';
const colorCalificacion = (c) => (c >= APROBATORIA ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400');

function VistaMisResultados({ porExamen, cargando, error, revisar, irAEvaluaciones }) {
  const totalIntentos = porExamen.reduce((suma, g) => suma + g.intentos.length, 0);
  const promedioMejores = porExamen.length
    ? porExamen.reduce((suma, g) => suma + g.mejor.calificacion, 0) / porExamen.length
    : null;

  return (
    <div>
      <div className={`${tarjeta} p-6 mb-8`}>
        <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Mis Resultados</h2>
        <p className="text-gray-500 dark:text-gray-400">Tus calificaciones por evaluación. Abre cualquier intento para revisar tus respuestas y la retroalimentación.</p>
        {porExamen.length > 0 && (
          <div className="flex flex-wrap gap-6 mt-5 text-sm">
            <div><span className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider text-xs block">Evaluaciones</span><span className="text-2xl font-black text-gray-900 dark:text-white">{porExamen.length}</span></div>
            <div><span className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider text-xs block">Intentos</span><span className="text-2xl font-black text-gray-900 dark:text-white">{totalIntentos}</span></div>
            <div><span className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider text-xs block">Promedio (mejores)</span><span className={`text-2xl font-black ${colorCalificacion(promedioMejores)}`}>{promedioMejores.toFixed(1)}</span></div>
          </div>
        )}
      </div>

      {cargando && !porExamen.length ? (
        <div className={`${tarjeta} flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20`}>
          <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando tus resultados...
        </div>
      ) : error ? (
        <div className={`${tarjeta} p-10 text-center text-red-600 dark:text-red-400 font-bold`}>{error}</div>
      ) : !porExamen.length ? (
        <div className={`${tarjeta} flex flex-col items-center text-center p-16`}>
          <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4">grading</span>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aún no has entregado evaluaciones</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">Cuando entregues una evaluación, aquí verás tu calificación y podrás revisar tus respuestas.</p>
          <button onClick={irAEvaluaciones} className="py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer border-none outline-none">
            Ir a mis evaluaciones
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {porExamen.map((grupo) => (
            <div key={grupo.cuestionarioId} className={`${tarjeta} p-6`}>
              <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-500">assignment</span> {grupo.nombre}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {grupo.materia || 'Materia General'} · {grupo.intentos.length} {grupo.intentos.length === 1 ? 'intento' : 'intentos'}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Mejor calificación</div>
                  <div className={`text-4xl font-black ${colorCalificacion(grupo.mejor.calificacion)}`}>{grupo.mejor.calificacion.toFixed(1)}</div>
                </div>
              </div>

              <ul className="divide-y divide-gray-100 dark:divide-gray-700 border-t border-gray-100 dark:border-gray-700">
                {grupo.intentos.map((intento, i) => (
                  <li key={intento.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3 text-sm">
                    <span className="text-gray-500 dark:text-gray-400 w-24">Intento {grupo.intentos.length - i}</span>
                    <span className="text-gray-700 dark:text-gray-300 flex-1 min-w-[10rem]">
                      {formatearFecha(intento.fecha)}
                      {intento.en_papel && <span className="ml-2 text-xs font-bold text-gray-500 dark:text-gray-400">En papel</span>}
                      {intento.entrega_automatica && (
                        <span className="ml-2 text-xs font-bold text-amber-700 dark:text-amber-400" title="Se acabó el tiempo y se entregó con tus respuestas guardadas">Entrega automática</span>
                      )}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400">{intento.puntos_obtenidos}/{intento.puntos_totales} pts</span>
                    <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">timer</span>{formatearTiempo(intento.tiempo_segundos)}
                    </span>
                    <span className={`font-black text-lg w-12 text-right ${colorCalificacion(intento.calificacion)}`}>{intento.calificacion.toFixed(1)}</span>
                    <button onClick={() => revisar(intento.id)} className="flex items-center gap-1 py-1.5 px-3 bg-white dark:bg-gray-800 border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg font-bold cursor-pointer outline-none">
                      <span className="material-symbols-outlined text-[18px]">visibility</span> Revisar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default VistaMisResultados;
