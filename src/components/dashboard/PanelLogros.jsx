import React, { useState } from 'react';
import Tarjeta from '../ui/Tarjeta';
import { textoFechaLogro, textoRacha } from '../../utils/logros';

const VISIBLES = 6; // insignias antes de "Ver todas"

/**
 * 6.12 Constancia e insignias del estudiante, sin puntos ni comparaciones: su racha de práctica, lo que
 * ya logró y, discreto, lo que le falta para la siguiente meta.
 */
function PanelLogros({ logros, irATemas }) {
  const [todas, setTodas] = useState(false);
  if (!logros) return null;
  const { racha, insignias, siguientes } = logros;
  const { titulo, detalle } = textoRacha(racha);
  const mostradas = todas ? insignias : insignias.slice(0, VISIBLES);

  return (
    <Tarjeta como="section" className="mb-6" aria-labelledby="titulo-constancia">
      <h3 id="titulo-constancia" className="text-lg font-bold text-gray-900 dark:text-white mb-4">Constancia</h3>

      <div className="flex items-center gap-4">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${racha.actual > 0
          ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300'
          : 'bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500'}`}>
          <span className="material-symbols-outlined text-3xl" aria-hidden="true">local_fire_department</span>
        </div>
        <div>
          <p className="text-xl font-black text-gray-900 dark:text-white m-0">{titulo}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 m-0">{detalle}</p>
        </div>
      </div>

      <h4 className="text-sm font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-6 mb-3">Tus logros</h4>
      {insignias.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 m-0">
          Aquí aparecerán tus logros: días seguidos practicando, preguntas que dominas en el repaso y temas que superas.
        </p>
      ) : (
        <>
          <ul className="grid sm:grid-cols-2 gap-3 list-none p-0 m-0">
            {mostradas.map((insignia) => {
              const enlace = insignia.tipo === 'tema' && insignia.examen_id && irATemas;
              const contenido = (
                <>
                  <span className="material-symbols-outlined text-marca-600 dark:text-marca-400 text-[22px] shrink-0" aria-hidden="true">{insignia.icono}</span>
                  <span className="min-w-0">
                    <span className="block font-bold text-gray-900 dark:text-white">{insignia.titulo}</span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">{insignia.detalle}</span>
                    {insignia.fecha && <span className="block text-xs text-gray-400 dark:text-gray-500 mt-0.5">{textoFechaLogro(insignia.fecha)}</span>}
                  </span>
                </>
              );
              const clases = 'flex items-start gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 text-left w-full';
              return (
                <li key={insignia.id}>
                  {enlace ? (
                    <button type="button" onClick={() => irATemas(insignia.examen_id)} className={`${clases} cursor-pointer hover:border-marca-200 dark:hover:border-marca-800 outline-none focus-visible:ring-2 focus-visible:ring-marca-400`} title="Ver el mapa de temas de este examen">
                      {contenido}
                    </button>
                  ) : (
                    <div className={clases}>{contenido}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {insignias.length > VISIBLES && (
            <button type="button" onClick={() => setTodas((v) => !v)} className="mt-3 text-sm font-bold text-marca-600 dark:text-marca-400 bg-transparent border-none cursor-pointer p-0 hover:underline">
              {todas ? 'Ver menos' : `Ver los ${insignias.length} logros`}
            </button>
          )}
        </>
      )}

      {siguientes.length > 0 && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-5 mb-0">
          <span className="font-bold">Lo siguiente:</span>{' '}
          {siguientes.map((s) => `${s.titulo.charAt(0).toLowerCase()}${s.titulo.slice(1)} (te ${s.faltan === 1 ? 'falta' : 'faltan'} ${s.faltan})`).join(' · ')}
        </p>
      )}
    </Tarjeta>
  );
}

export default PanelLogros;
