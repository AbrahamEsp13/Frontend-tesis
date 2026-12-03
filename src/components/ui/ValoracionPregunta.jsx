import React from 'react';
import { MOTIVOS_VALORACION } from '../../utils/valoraciones';

const boton = 'flex items-center gap-1.5 py-1.5 px-3 rounded-full border-2 text-xs font-bold cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-400';
const inactivo = 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:border-gray-300';

/**
 * Docente, en la vista previa: ¿le sirve esta pregunta generada por la IA?
 * Datos para medir la calidad del generador. Pulsar la opción marcada la desmarca.
 * `valorar(util, motivo)`: util true/false, o null para quitar la valoración.
 */
function ValoracionPregunta({ valoracion, valorar }) {
  const util = valoracion?.util;
  const motivo = valoracion?.motivo;

  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 p-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Valoración de la pregunta generada">
        <span className="text-xs font-bold text-gray-500 dark:text-gray-400 mr-1">¿Te sirve esta pregunta?</span>
        <button
          type="button"
          aria-pressed={util === true}
          onClick={() => valorar(util === true ? null : true, null)}
          className={`${boton} ${util === true ? 'border-green-500 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' : inactivo}`}
        >
          <span className="material-symbols-outlined text-[16px]">thumb_up</span> Útil
        </button>
        <button
          type="button"
          aria-pressed={util === false}
          onClick={() => valorar(util === false ? null : false, null)}
          className={`${boton} ${util === false ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' : inactivo}`}
        >
          <span className="material-symbols-outlined text-[16px]">thumb_down</span> No útil
        </button>
      </div>
      {util === false && (
        <div className="flex flex-wrap items-center gap-2 mt-2" role="group" aria-label="Motivo">
          <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">¿Por qué?</span>
          {MOTIVOS_VALORACION.map((m) => (
            <button
              key={m.valor}
              type="button"
              aria-pressed={motivo === m.valor}
              onClick={() => valorar(false, motivo === m.valor ? null : m.valor)}
              className={`${boton} ${motivo === m.valor ? 'border-red-400 bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' : inactivo}`}
            >
              {m.texto}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ValoracionPregunta;
