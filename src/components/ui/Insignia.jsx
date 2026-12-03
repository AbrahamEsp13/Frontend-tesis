import React from 'react';

// Las clases van completas (no armadas con plantillas) para que Tailwind las detecte.
const COLORES = {
  gris:     'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300',
  azul:     'bg-marca-50 dark:bg-marca-900/20 border-marca-200 dark:border-marca-800 text-marca-700 dark:text-marca-300',
  verde:    'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400',
  amarillo: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-400',
  rojo:     'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400',
  morado:   'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300',
};

const FORMAS = {
  pildora: 'rounded-full',
  etiqueta: 'rounded-lg',
};

const TAMANOS = {
  sm: 'text-[11px] gap-1 px-2 py-0.5',
  md: 'text-xs gap-1 px-2.5 py-1',
};

/**
 * Etiqueta corta de estado o dato (Publicado, Borrador, 10 preguntas...).
 * - `color`: gris | azul | verde | amarillo | rojo | morado.
 * - `forma`: pildora (estados) | etiqueta (datos).
 * - `icono`: nombre de Material Symbols antes del texto.
 */
function Insignia({ color = 'gris', forma = 'pildora', tamano = 'md', icono, className = '', children, ...props }) {
  return (
    <span
      className={`inline-flex items-center font-bold border whitespace-nowrap ${COLORES[color]} ${FORMAS[forma]} ${TAMANOS[tamano]} ${className}`}
      {...props}
    >
      {icono && <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{icono}</span>}
      {children}
    </span>
  );
}

export default Insignia;
