import React from 'react';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { APROBATORIA, formatearFecha, formatearTiempo } from '../../utils/estadisticas';

import { EsqueletoLista } from '../ui/Esqueleto';
const colorCalificacion = (c) => (c >= APROBATORIA ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400');

function VistaMisResultados({ porExamen, cargando, error, revisar, verTemas, verNotas, irAEvaluaciones }) {
  const totalIntentos = porExamen.reduce((suma, g) => suma + g.intentos.length, 0);
  const promedioMejores = porExamen.length
    ? porExamen.reduce((suma, g) => suma + g.mejor.calificacion, 0) / porExamen.length
    : null;

  return (
    <div>
      <Tarjeta className="mb-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Mis Resultados</h2>
          {verNotas && <Boton variante="secundario" tamano="sm" icono="edit_note" onClick={verNotas}>Mis notas</Boton>}
        </div>
        <p className="text-gray-500 dark:text-gray-400">Tus calificaciones por evaluación. Abre cualquier intento para revisar tus respuestas y la retroalimentación.</p>
        {porExamen.length > 0 && (
          <div className="flex flex-wrap gap-6 mt-5 text-sm">
            <div><span className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider text-xs block">Evaluaciones</span><span className="text-2xl font-black text-gray-900 dark:text-white">{porExamen.length}</span></div>
            <div><span className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider text-xs block">Intentos</span><span className="text-2xl font-black text-gray-900 dark:text-white">{totalIntentos}</span></div>
            <div><span className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider text-xs block">Promedio (mejores)</span><span className={`text-2xl font-black ${colorCalificacion(promedioMejores)}`}>{promedioMejores.toFixed(1)}</span></div>
          </div>
        )}
      </Tarjeta>

      {cargando && !porExamen.length ? (
        <EsqueletoLista texto="Cargando tus resultados..." />
      ) : error ? (
        <Tarjeta relleno="ninguno" className="p-10 text-center text-red-600 dark:text-red-400 font-bold">{error}</Tarjeta>
      ) : !porExamen.length ? (
        <Tarjeta relleno="ninguno" className="flex flex-col items-center text-center p-16">
          <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4">grading</span>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aún no has entregado evaluaciones</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">Cuando entregues una evaluación, aquí verás tu calificación y podrás revisar tus respuestas.</p>
          <Boton onClick={irAEvaluaciones}>
            Ir a mis evaluaciones
          </Boton>
        </Tarjeta>
      ) : (
        <div className="space-y-5">
          {porExamen.map((grupo) => (
            <Tarjeta key={grupo.cuestionarioId}>
              <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-marca-500">assignment</span> {grupo.nombre}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {grupo.materia || 'Materia General'} · {grupo.intentos.length} {grupo.intentos.length === 1 ? 'intento' : 'intentos'}
                  </p>
                  <Boton variante="texto" tamano="sm" icono="insights" className="mt-2 -ml-3" onClick={() => verTemas(grupo.cuestionarioId)}>
                    Temas débiles
                  </Boton>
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
                    <Boton variante="secundario" tamano="sm" icono="visibility" onClick={() => revisar(intento.id)}>
                      Revisar
                    </Boton>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}

export default VistaMisResultados;
