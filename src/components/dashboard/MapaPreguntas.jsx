import React, { useEffect, useId, useRef, useState } from 'react';

// Clases completas para que Tailwind las detecte
const ESTILOS = {
  respondida: 'bg-marca-600 border-marca-600 text-white hover:bg-marca-700',
  pendiente: 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-marca-400',
};

const describir = ({ numero, respondida, marcada, actual }) =>
  `Pregunta ${numero}: ${respondida ? 'respondida' : 'sin responder'}${marcada ? ', marcada para revisar' : ''}${actual ? ' (actual)' : ''}`;

/**
 * Mapa de preguntas al presentar (5.12): un botón en la barra de abajo que abre una cuadrícula con
 * cada pregunta respondida, pendiente o marcada para revisar; al elegir una, va a ella.
 * estados = [{ respondida, marcada }] en el orden en que el estudiante ve las preguntas.
 */
function MapaPreguntas({ estados, actual, irA }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const boton = useRef(null);
  const panel = useRef(null);
  const marcadas = estados.filter((e) => e.marcada).length;

  // Al abrir, el foco va a la pregunta actual; Escape o un clic fuera lo cierran
  useEffect(() => {
    if (!abierto) return undefined;
    panel.current?.querySelector(`[data-indice="${actual}"]`)?.focus();
    const fuera = (e) => {
      if (!panel.current?.contains(e.target) && !boton.current?.contains(e.target)) setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto, actual]);

  const cerrar = () => { setAbierto(false); boton.current?.focus(); };
  const elegir = (indice) => { setAbierto(false); irA(indice); };

  return (
    <div className="relative">
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        aria-controls={`${id}-panel`}
        className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">grid_view</span>
        Mapa
        {marcadas > 0 && (
          <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
            · <span className="material-symbols-outlined text-[16px]" aria-hidden="true">flag</span>{marcadas}
            <span className="sr-only">{marcadas === 1 ? 'marcada' : 'marcadas'} para revisar</span>
          </span>
        )}
      </button>

      {abierto && (
        <div
          ref={panel}
          id={`${id}-panel`}
          role="dialog"
          aria-label="Mapa de preguntas"
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } }}
          className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-[min(22rem,calc(100vw-2rem))] p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="m-0 text-sm font-bold text-gray-900 dark:text-white">Mapa de preguntas</h2>
            <button type="button" onClick={cerrar} aria-label="Cerrar el mapa" className="w-8 h-8 -m-1 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent border-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>
          <ol className="m-0 list-none grid grid-cols-6 gap-2 max-h-64 overflow-y-auto p-1.5">
            {estados.map((estado, indice) => {
              const numero = indice + 1;
              return (
                <li key={numero}>
                  <button
                    type="button"
                    data-indice={indice}
                    onClick={() => elegir(indice)}
                    aria-label={describir({ numero, ...estado, actual: indice === actual })}
                    aria-current={indice === actual ? 'step' : undefined}
                    className={`relative w-full aspect-square rounded-lg border-2 text-sm font-bold tabular-nums cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-marca-400 dark:focus-visible:ring-offset-gray-800 ${estado.respondida ? ESTILOS.respondida : ESTILOS.pendiente} ${indice === actual ? 'ring-2 ring-offset-2 ring-gray-400 dark:ring-gray-500 dark:ring-offset-gray-800' : ''}`}
                  >
                    {numero}
                    {estado.marcada && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-400 text-gray-900 flex items-center justify-center shadow" aria-hidden="true">
                        <span className="material-symbols-outlined text-[13px]">flag</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
          {/* Leyenda: cada estado con su muestra y su nombre */}
          <ul className="m-0 mt-3 p-0 list-none flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300" aria-hidden="true">
            <li className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-marca-600" /> Respondida</li>
            <li className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded border-2 border-gray-300 dark:border-gray-600" /> Sin responder</li>
            <li className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-amber-400 text-gray-900 flex items-center justify-center"><span className="material-symbols-outlined text-[11px]">flag</span></span>
              Para revisar
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

export default MapaPreguntas;
