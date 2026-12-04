import React, { useEffect, useRef } from 'react';
import { haceCuanto, textoNotificacion } from '../../utils/notificaciones';
import Boton from '../ui/Boton';

import { EsqueletoRenglones } from '../ui/Esqueleto';
const ICONOS = {
  nuevo_examen: { icono: 'assignment', color: 'text-marca-600 dark:text-marca-400 bg-marca-50 dark:bg-marca-900/30' },
  por_vencer: { icono: 'alarm', color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30' },
  entregas: { icono: 'assignment_turned_in', color: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30' },
};

/**
 * Campana de la barra superior con el panel de notificaciones (4.8).
 * `notificaciones` viene de useNotificaciones; `abrir(n)` lleva a donde corresponde.
 */
function Notificaciones({ notificaciones, abierto, setAbierto, abrir }) {
  const { lista, noLeidas, cargando, error, marcarTodas } = notificaciones;
  const panel = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (e) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('keydown', alTeclear);
    panel.current?.focus();
    return () => document.removeEventListener('keydown', alTeclear);
  }, [abierto, setAbierto]);

  const etiqueta = noLeidas ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones';

  return (
    <div className="sm:relative">
      {/* No es <Boton>: el contador va dentro del botón, y Boton con children deja de ser de solo ícono */}
      <button type="button" onClick={() => setAbierto(!abierto)} aria-label={etiqueta} aria-expanded={abierto} className="relative w-11 h-11 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-300 hover:text-marca-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer bg-transparent border-none outline-none focus-visible:ring-2 focus-visible:ring-marca-400">
        <span className="material-symbols-outlined">notifications</span>
        {noLeidas > 0 && (
          <span aria-hidden="true" className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[11px] font-bold leading-[18px] text-center">
            {noLeidas > 9 ? '9+' : noLeidas}
          </span>
        )}
      </button>

      {abierto && (
        <>
          {/* Clic fuera del panel: lo cierra */}
          <button type="button" aria-label="Cerrar notificaciones" onClick={() => setAbierto(false)} className="fixed inset-0 w-full h-full bg-transparent border-none cursor-default z-40" />
          <div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-label="Notificaciones"
            className="fixed sm:absolute left-2 right-2 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-3 sm:w-96 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 z-50 overflow-hidden outline-none"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-700">
              <h2 className="m-0 text-base font-bold text-gray-900 dark:text-white">Notificaciones</h2>
              {noLeidas > 0 && (
                <Boton variante="texto" tamano="sm" onClick={marcarTodas}>
                  Marcar todas como leídas
                </Boton>
              )}
            </div>

            <div className="max-h-[70vh] overflow-y-auto">
              {cargando && !lista.length ? (
                <EsqueletoRenglones texto="Cargando..." renglones={3} className="px-5 py-4" />
              ) : error && !lista.length ? (
                <p className="m-0 px-5 py-8 text-sm text-red-600 dark:text-red-400 text-center">{error}</p>
              ) : !lista.length ? (
                <div className="px-5 py-10 text-center">
                  <span className="material-symbols-outlined text-4xl text-gray-300 dark:text-gray-600 block mb-2" aria-hidden="true">notifications_off</span>
                  <p className="m-0 text-sm text-gray-500 dark:text-gray-400">No tienes notificaciones.</p>
                </div>
              ) : (
                <ul className="m-0 p-0 list-none">
                  {lista.map((n) => {
                    const { titulo, detalle } = textoNotificacion(n);
                    const estilo = ICONOS[n.tipo] || ICONOS.nuevo_examen;
                    return (
                      <li key={n.id} className="border-b last:border-b-0 border-gray-100 dark:border-gray-700">
                        <button
                          type="button"
                          onClick={() => abrir(n)}
                          className={`w-full text-left flex items-start gap-3 px-5 py-3 border-none cursor-pointer outline-none transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/60 focus-visible:bg-gray-100 dark:focus-visible:bg-gray-700 ${n.leida ? 'bg-transparent' : 'bg-marca-50/60 dark:bg-marca-900/10'}`}
                        >
                          <span className={`material-symbols-outlined text-[20px] rounded-full w-9 h-9 flex items-center justify-center shrink-0 ${estilo.color}`} aria-hidden="true">{estilo.icono}</span>
                          <span className="flex-1 min-w-0">
                            <span className={`block text-sm text-gray-900 dark:text-gray-100 break-words ${n.leida ? 'font-medium' : 'font-bold'}`}>{titulo}</span>
                            <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">{detalle} · {haceCuanto(n.fecha)}</span>
                          </span>
                          {!n.leida && <span className="w-2.5 h-2.5 rounded-full bg-marca-600 mt-1.5 shrink-0" aria-label="Sin leer" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Notificaciones;
