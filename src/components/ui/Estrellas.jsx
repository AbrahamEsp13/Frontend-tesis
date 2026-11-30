import React, { useState } from 'react';

const RANGO = [1, 2, 3, 4, 5];

/** Promedio de 1 a 5 en estrellas (solo lectura), con el número de valoraciones. */
export function PromedioEstrellas({ promedio, total, tamano = 'text-[18px]' }) {
  if (!total) {
    return <span className="text-sm text-gray-400 dark:text-gray-500">Sin valoraciones</span>;
  }
  return (
    <span className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300" aria-label={`${promedio} de 5 estrellas, ${total} ${total === 1 ? 'valoración' : 'valoraciones'}`}>
      <span className="flex" aria-hidden="true">
        {RANGO.map((n) => (
          <span
            key={n}
            className={`material-symbols-outlined ${tamano} ${promedio >= n - 0.25 ? 'text-amber-500' : promedio >= n - 0.75 ? 'text-amber-400' : 'text-gray-300 dark:text-gray-600'}`}
            style={{ fontVariationSettings: `'FILL' ${promedio >= n - 0.25 ? 1 : 0}` }}
          >
            {promedio >= n - 0.25 ? 'star' : promedio >= n - 0.75 ? 'star_half' : 'star'}
          </span>
        ))}
      </span>
      <span className="font-bold">{promedio.toFixed(1)}</span>
      <span className="text-gray-400 dark:text-gray-500">({total})</span>
    </span>
  );
}

/** Elegir de 1 a 5 estrellas. Pulsar la estrella elegida otra vez la quita (onCambiar(null)). */
export function ElegirEstrellas({ valor, onCambiar, deshabilitado = false }) {
  const [encima, setEncima] = useState(null);
  const mostrado = encima ?? valor ?? 0;
  return (
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Tu valoración" onMouseLeave={() => setEncima(null)}>
      {RANGO.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={valor === n}
          aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
          title={valor === n ? 'Quitar tu valoración' : `${n} de 5`}
          disabled={deshabilitado}
          onMouseEnter={() => setEncima(n)}
          onClick={() => onCambiar(valor === n ? null : n)}
          className="p-0.5 bg-transparent border-none cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:cursor-wait"
        >
          <span
            className={`material-symbols-outlined text-[28px] transition-colors ${n <= mostrado ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}
            style={{ fontVariationSettings: `'FILL' ${n <= mostrado ? 1 : 0}` }}
            aria-hidden="true"
          >
            star
          </span>
        </button>
      ))}
    </div>
  );
}
