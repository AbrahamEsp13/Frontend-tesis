import React, { useId } from 'react';

const BOTON_MOVER = 'w-7 h-7 flex items-center justify-center rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-default cursor-pointer bg-transparent border-none outline-none focus-visible:ring-2 focus-visible:ring-marca-400';

/**
 * Qué preguntas imprimir y en qué orden (5.7), sin tocar el examen.
 * preguntas: las del examen (con `id`); seleccion: ids en el orden impreso, o null = todas en su orden.
 * Arriba van las elegidas (con flechas para moverlas) y abajo las demás, en el orden del examen.
 */
function SeleccionPreguntas({ preguntas, seleccion, alCambiar }) {
  const id = useId();
  const elegir = seleccion !== null;
  const elegidas = new Set(seleccion ?? []);
  const porId = new Map(preguntas.map((p, i) => [p.id, { pregunta: p, numero: i + 1 }]));
  const filas = [
    ...(seleccion ?? []).map((clave) => ({ clave, ...porId.get(clave), marcada: true })),
    ...preguntas.filter((p) => !elegidas.has(p.id)).map((p) => ({ clave: p.id, ...porId.get(p.id), marcada: false })),
  ];
  const lista = seleccion ?? [];

  const marcar = (clave, marcada) => alCambiar(marcada ? [...lista, clave] : lista.filter((c) => c !== clave));
  const mover = (posicion, paso) => {
    const nueva = [...lista];
    [nueva[posicion], nueva[posicion + paso]] = [nueva[posicion + paso], nueva[posicion]];
    alCambiar(nueva);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 mb-2">
        <label className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
          <input type="radio" name={`${id}-modo`} checked={!elegir} onChange={() => alCambiar(null)} className="accent-marca-600" />
          Todas ({preguntas.length}), en el orden del examen
        </label>
        <label className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
          <input type="radio" name={`${id}-modo`} checked={elegir} onChange={() => alCambiar(preguntas.map((p) => p.id))} className="accent-marca-600" />
          Elegir cuáles y en qué orden
        </label>
      </div>
      {elegir && (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-1.5 text-xs">
            <span className="font-bold text-gray-700 dark:text-gray-200" aria-live="polite">
              {lista.length} de {preguntas.length} {preguntas.length === 1 ? 'pregunta' : 'preguntas'}
            </span>
            <button type="button" onClick={() => alCambiar(preguntas.map((p) => p.id))} className="text-marca-600 dark:text-marca-400 font-bold bg-transparent border-none p-0 cursor-pointer hover:underline">
              Todas en el orden del examen
            </button>
            <button type="button" onClick={() => alCambiar([])} className="text-marca-600 dark:text-marca-400 font-bold bg-transparent border-none p-0 cursor-pointer hover:underline">
              Ninguna
            </button>
          </div>
          <ol className="max-h-64 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700/60" aria-label="Preguntas del examen impreso">
            {filas.map(({ clave, pregunta, numero, marcada }, posicion) => (
              <li key={clave} className={`flex items-center gap-2 px-2 py-1.5 ${marcada ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-900/40'}`}>
                <input
                  type="checkbox"
                  checked={marcada}
                  onChange={(e) => marcar(clave, e.target.checked)}
                  aria-label={`Imprimir la pregunta ${numero}`}
                  className="accent-marca-600 shrink-0"
                />
                <span className={`w-7 shrink-0 text-right text-xs font-bold ${marcada ? 'text-marca-700 dark:text-marca-300' : 'text-gray-400 dark:text-gray-500'}`}>
                  {marcada ? `${posicion + 1}.` : ''}
                </span>
                <span className={`flex-1 min-w-0 truncate text-sm ${marcada ? 'text-gray-800 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`} title={pregunta.pregunta}>
                  {pregunta.pregunta}
                </span>
                <span className="shrink-0 text-[11px] text-gray-400 dark:text-gray-500">#{numero}</span>
                {marcada && (
                  <span className="shrink-0 flex">
                    <button type="button" className={BOTON_MOVER} disabled={posicion === 0} onClick={() => mover(posicion, -1)} aria-label={`Subir la pregunta ${numero}`}>
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_upward</span>
                    </button>
                    <button type="button" className={BOTON_MOVER} disabled={posicion === lista.length - 1} onClick={() => mover(posicion, 1)} aria-label={`Bajar la pregunta ${numero}`}>
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_downward</span>
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
            El número de la derecha es el que tiene en el examen. Las que no imprimas no cuentan al calificar la hoja con foto.
          </p>
        </>
      )}
    </div>
  );
}

export default SeleccionPreguntas;
