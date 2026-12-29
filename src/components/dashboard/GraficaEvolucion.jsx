import React, { useId, useState } from 'react';
import { APROBATORIA } from '../../utils/estadisticas';
import { formatearDia } from '../../utils/progreso';

// 6.5 Evolución de las calificaciones de una materia: una línea (color de marca, la misma serie que
// GraficaPromedios) de 0 a 10, con la línea de la calificación aprobatoria. Los puntos van en el orden en
// que presentó cada evaluación; al pasar el puntero o enfocarlos sale el detalle, y "Ver tabla" muestra
// todo sin gráfica. Una sola serie: sin leyenda (el título de la tarjeta la nombra).

const MARCAS = [0, 2, 4, 6, 8, 10];
const ALTO = 160; // px del área de la gráfica

const y = (valor) => 100 - (Math.max(0, Math.min(10, valor)) / 10) * 100; // % desde arriba
const x = (i, n) => (n === 1 ? 50 : (i / (n - 1)) * 100);                 // % desde la izquierda

/** evaluaciones = [{ cuestionarioId, nombre, fecha (Date), calificacion, intentos }], de la más antigua a la más reciente. */
function GraficaEvolucion({ evaluaciones, materia, alElegir }) {
  const id = useId();
  const [tabla, setTabla] = useState(false);
  const n = evaluaciones.length;
  const puntos = evaluaciones.map((e, i) => `${x(i, n)},${y(e.calificacion)}`).join(' ');

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <p id={`${id}-desc`} className="m-0 text-xs text-gray-500 dark:text-gray-400">
          Mejor calificación de cada evaluación de {materia}, en el orden en que las presentaste. La línea marcada es el {APROBATORIA}.
        </p>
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
                <th scope="col" className="pb-2 pr-3 text-left font-bold">Evaluación</th>
                <th scope="col" className="pb-2 px-3 text-left font-bold">Fecha</th>
                <th scope="col" className="pb-2 px-3 text-right font-bold">Intentos</th>
                <th scope="col" className="pb-2 pl-3 text-right font-bold">Calificación</th>
              </tr>
            </thead>
            <tbody>
              {evaluaciones.map((e) => (
                <tr key={e.cuestionarioId} className="border-t border-gray-100 dark:border-gray-700">
                  <th scope="row" className="py-2 pr-3 text-left font-bold text-gray-800 dark:text-gray-100">{e.nombre}</th>
                  <td className="py-2 px-3 whitespace-nowrap">{formatearDia(e.fecha)}</td>
                  <td className="py-2 px-3 text-right tabular-nums">{e.intentos}</td>
                  <td className="py-2 pl-3 text-right font-bold tabular-nums text-gray-800 dark:text-gray-100">
                    {e.calificacion.toFixed(1)}{e.calificacion < APROBATORIA && <span className="sr-only"> (reprobatoria)</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex gap-2">
          {/* Eje Y */}
          <div className="relative w-5 shrink-0 text-[11px] text-gray-400 dark:text-gray-500 tabular-nums" style={{ height: ALTO }} aria-hidden="true">
            {MARCAS.map((m) => (
              <span key={m} className={`absolute right-0 -translate-y-1/2 ${m === APROBATORIA ? 'font-bold text-gray-600 dark:text-gray-300' : ''}`} style={{ top: `${y(m)}%` }}>{m}</span>
            ))}
          </div>
          {/* Área: márgenes laterales para que los puntos de los extremos no se corten */}
          <div className="relative flex-1 mx-3" style={{ height: ALTO }}>
            {MARCAS.map((m) => (
              <span key={m} aria-hidden="true"
                className={`absolute -left-3 -right-3 h-px ${m === APROBATORIA ? 'bg-gray-400 dark:bg-gray-500' : 'bg-gray-100 dark:bg-gray-700'}`}
                style={{ top: `${y(m)}%` }} />
            ))}
            {n > 1 && (
              <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <polyline points={puntos} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
                  className="stroke-marca-500" />
              </svg>
            )}
            <ol className="absolute inset-0 m-0 p-0 list-none" aria-describedby={`${id}-desc`}>
              {evaluaciones.map((e, i) => {
                const reprueba = e.calificacion < APROBATORIA;
                const izquierda = x(i, n);
                // El detalle se alinea hacia dentro en los extremos para no salirse de la tarjeta
                const alineacion = izquierda > 70 ? 'right-0' : izquierda < 30 ? 'left-0' : 'left-1/2 -translate-x-1/2';
                return (
                  <li key={e.cuestionarioId} className="group absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${izquierda}%`, top: `${y(e.calificacion)}%` }}>
                    <button
                      type="button"
                      onClick={alElegir ? () => alElegir(e) : undefined}
                      aria-label={`${e.nombre}, ${formatearDia(e.fecha)}: ${e.calificacion.toFixed(1)}${reprueba ? ', reprobatoria' : ''}.${alElegir ? ' Abrir la revisión.' : ''}`}
                      className="relative block w-7 h-7 rounded-full bg-transparent border-none p-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400"
                    >
                      {/* Marcador de 10 px con anillo del color de la tarjeta */}
                      <span aria-hidden="true"
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-marca-500 ring-2 ring-white dark:ring-gray-800 group-hover:scale-125 transition-transform" />
                    </button>
                    {/* La última calificación va escrita; las demás, en el detalle */}
                    {i === n - 1 && (
                      <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 bottom-full mb-0.5 text-xs font-bold text-gray-800 dark:text-gray-100 tabular-nums group-hover:invisible group-focus-within:invisible">
                        {e.calificacion.toFixed(1)}
                      </span>
                    )}
                    <span aria-hidden="true"
                      className={`hidden group-hover:block group-focus-within:block absolute z-10 bottom-full mb-2 ${alineacion} px-3 py-2 rounded-lg bg-gray-900 dark:bg-gray-950 text-white text-xs shadow-lg pointer-events-none w-max max-w-[14rem]`}>
                      <strong className="block text-sm">
                        {e.calificacion.toFixed(1)}
                        {reprueba && <span className="material-symbols-outlined text-[14px] text-red-300 align-middle ml-1">warning</span>}
                      </strong>
                      <span className="block text-gray-200 font-semibold">{e.nombre}</span>
                      <span className="text-gray-300">{formatearDia(e.fecha)} · {e.intentos} {e.intentos === 1 ? 'intento' : 'intentos'}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

export default GraficaEvolucion;
