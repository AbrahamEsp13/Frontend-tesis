import React from 'react';
import { formatearFechaLimite } from '../../utils/configuracion';

const CATEGORIAS = {
  por_encima: { icono: 'trending_up', texto: 'por encima del promedio del grupo' },
  en_el_promedio: { icono: 'trending_flat', texto: 'en el promedio del grupo' },
  por_debajo: { icono: 'trending_down', texto: 'por debajo del promedio del grupo' },
};

/**
 * 6.13 Posición anónima del estudiante en el grupo (si el docente la activó): dónde queda su mejor
 * calificación respecto al promedio. Sin nombres ni lugares. Tono neutro: es una referencia, no un ranking.
 */
function PosicionGrupo({ posicion }) {
  if (!posicion) return null;
  const caja = 'mt-4 flex items-start gap-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 rounded-xl p-3';

  if (!posicion.disponible) {
    return (
      <p className={caja}>
        <span className="material-symbols-outlined text-[18px] text-gray-500 dark:text-gray-400" aria-hidden="true">groups</span>
        <span>
          {posicion.motivo === 'abierto'
            ? `Verás cómo te fue respecto a tu grupo cuando cierre la evaluación (${formatearFechaLimite(posicion.desde)}).`
            : `Verás cómo te fue respecto a tu grupo cuando la hayan entregado al menos ${posicion.minimo} estudiantes.`}
        </span>
      </p>
    );
  }

  const categoria = CATEGORIAS[posicion.categoria];
  return (
    <div className={caja}>
      <span className="material-symbols-outlined text-[18px] text-marca-600 dark:text-marca-400" aria-hidden="true">{categoria.icono}</span>
      <div>
        <p className="m-0 font-bold">
          Tu mejor calificación ({posicion.tu_mejor.toFixed(1)}) está {categoria.texto}
          {posicion.cuarto_superior ? ', entre el 25 % más alto.' : '.'}
        </p>
        <p className="m-0 text-gray-500 dark:text-gray-400">
          Promedio del grupo: {posicion.promedio_grupo.toFixed(1)}, con {posicion.estudiantes} estudiantes. Es anónimo: tus compañeros no ven tu calificación ni tú la de ellos.
        </p>
      </div>
    </div>
  );
}

export default PosicionGrupo;
