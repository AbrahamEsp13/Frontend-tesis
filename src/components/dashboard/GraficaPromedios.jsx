import React, { useId, useState } from 'react';
import { APROBATORIA } from '../../utils/estadisticas';

// Barras horizontales de promedios (5.10), de 0 a 10, con la línea de la calificación aprobatoria.
// Una sola serie: todas las barras van en el color de marca (validado contra el fondo claro y el
// oscuro); el valor va en la punta y, si reprueba, con un ícono y el texto para lectores de pantalla.
// Al pasar el puntero o enfocar una fila sale el detalle, y "Ver tabla" muestra todo sin gráfica.

const MAXIMO = 10;
const MARCAS = [0, 2, 4, 6, 8, 10];
const pct = (valor) => `${(Math.max(0, Math.min(MAXIMO, valor)) / MAXIMO) * 100}%`;

/** Valor con su estado: la nota y, si reprueba, un ícono (nunca solo el color). */
function Valor({ valor }) {
  if (valor == null) return <span className="text-gray-400 dark:text-gray-500">Sin entregas</span>;
  const reprueba = valor < APROBATORIA;
  return (
    <span className="inline-flex items-center gap-0.5 font-bold text-gray-800 dark:text-gray-100 tabular-nums">
      {valor.toFixed(1)}
      {reprueba && (
        <>
          <span className="material-symbols-outlined text-[16px] text-red-600 dark:text-red-400" aria-hidden="true">warning</span>
          <span className="sr-only"> (reprobatorio)</span>
        </>
      )}
    </span>
  );
}

/**
 * filas = [{ clave, etiqueta, valor (0 a 10 o null), detalle (texto para el tooltip), extras: [{ titulo, valor }], alElegir }].
 * extras son las columnas adicionales de la vista de tabla.
 */
function GraficaPromedios({ filas, descripcion }) {
  const id = useId();
  const [tabla, setTabla] = useState(false);
  const titulosExtra = filas[0]?.extras?.map((e) => e.titulo) ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <p id={`${id}-desc`} className="m-0 text-xs text-gray-500 dark:text-gray-400">{descripcion}</p>
        <button
          type="button"
          onClick={() => setTabla((t) => !t)}
          aria-pressed={tabla}
          className="text-xs font-bold text-marca-600 dark:text-marca-400 bg-transparent border-none p-0 cursor-pointer hover:underline outline-none focus-visible:underline"
        >
          {tabla ? 'Ver gráfica' : 'Ver tabla'}
        </button>
      </div>

      {tabla ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-gray-600 dark:text-gray-300" aria-describedby={`${id}-desc`}>
            <thead>
              <tr className="text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500">
                <th scope="col" className="pb-2 pr-3 text-left font-bold">Nombre</th>
                {titulosExtra.map((t) => <th key={t} scope="col" className="pb-2 px-3 text-right font-bold">{t}</th>)}
                <th scope="col" className="pb-2 pl-3 text-right font-bold">Promedio</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.clave} className="border-t border-gray-100 dark:border-gray-700">
                  <th scope="row" className="py-2 pr-3 text-left font-bold text-gray-800 dark:text-gray-100">
                    {f.alElegir ? (
                      <button type="button" onClick={f.alElegir} className="text-left font-bold text-gray-800 dark:text-gray-100 bg-transparent border-none p-0 cursor-pointer hover:underline outline-none focus-visible:underline">{f.etiqueta}</button>
                    ) : f.etiqueta}
                  </th>
                  {f.extras?.map((e) => <td key={e.titulo} className="py-2 px-3 text-right tabular-nums">{e.valor}</td>)}
                  <td className="py-2 pl-3 text-right"><Valor valor={f.valor} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div role="list" aria-describedby={`${id}-desc`} className="relative">
          {/* Líneas de referencia detrás de todas las barras: tenues y la aprobatoria más marcada */}
          <div aria-hidden="true" className="absolute inset-0 grid grid-cols-[minmax(0,9rem)_1fr] sm:grid-cols-[minmax(0,11rem)_1fr] gap-3 pointer-events-none">
            <span />
            <span className="relative mr-14">
              {MARCAS.map((m) => (
                <span key={m} className={`absolute top-0 bottom-5 w-px ${m === APROBATORIA ? 'bg-gray-400 dark:bg-gray-500' : 'bg-gray-100 dark:bg-gray-700'}`} style={{ left: pct(m) }} />
              ))}
            </span>
          </div>
          {/* Filas: nombre | barra (el área de la barra lleva las líneas de referencia) */}
          {filas.map((f) => {
            const Elemento = f.alElegir ? 'button' : 'div';
            return (
              <div role="listitem" key={f.clave} className="relative group z-[1]">
                <Elemento
                  {...(f.alElegir ? { type: 'button', onClick: f.alElegir } : { tabIndex: 0 })}
                  aria-label={`${f.etiqueta}: ${f.valor == null ? 'sin entregas' : `promedio ${f.valor.toFixed(1)}${f.valor < APROBATORIA ? ', reprobatorio' : ''}`}. ${f.detalle ?? ''}`}
                  className="w-full grid grid-cols-[minmax(0,9rem)_1fr] sm:grid-cols-[minmax(0,11rem)_1fr] items-center gap-3 py-1.5 px-1 -mx-1 rounded-lg text-left bg-transparent border-none cursor-pointer outline-none hover:bg-gray-500/5 dark:hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-marca-400"
                >
                  <span className="truncate text-sm text-gray-700 dark:text-gray-200" title={f.etiqueta}>{f.etiqueta}</span>
                  <span className="relative block h-6 mr-14">
                    {f.valor != null && (
                      <span aria-hidden="true" className="absolute left-0 top-1 h-4 rounded-r-[4px] bg-marca-500 group-hover:bg-marca-600 transition-colors" style={{ width: `max(2px, ${pct(f.valor)})` }} />
                    )}
                    <span className="absolute top-0.5 h-5 px-1 flex items-center whitespace-nowrap text-sm rounded bg-white dark:bg-gray-800" style={{ left: f.valor == null ? 0 : `calc(${pct(f.valor)} + 2px)` }} aria-hidden="true">
                      <Valor valor={f.valor} />
                    </span>
                  </span>
                </Elemento>
                {/* Tooltip: el valor primero y luego el detalle */}
                {f.detalle && (
                  <span aria-hidden="true" className="hidden group-hover:block group-focus-within:block absolute z-10 right-0 bottom-full mb-1 px-3 py-2 rounded-lg bg-gray-900 dark:bg-gray-950 text-white text-xs shadow-lg pointer-events-none max-w-[16rem]">
                    <strong className="block text-sm">{f.valor == null ? 'Sin entregas' : `Promedio ${f.valor.toFixed(1)}`}</strong>
                    <span className="text-gray-300">{f.detalle}</span>
                  </span>
                )}
              </div>
            );
          })}
          {/* Eje: 0 a 10 y la aprobatoria */}
          <div className="grid grid-cols-[minmax(0,9rem)_1fr] sm:grid-cols-[minmax(0,11rem)_1fr] gap-3 mt-1" aria-hidden="true">
            <span />
            <span className="relative h-4 mr-14 text-[11px] text-gray-400 dark:text-gray-500 tabular-nums">
              {MARCAS.map((m) => (
                <span key={m} className={`absolute -translate-x-1/2 ${m === APROBATORIA ? 'font-bold text-gray-600 dark:text-gray-300' : ''}`} style={{ left: pct(m) }}>{m}</span>
              ))}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default GraficaPromedios;
