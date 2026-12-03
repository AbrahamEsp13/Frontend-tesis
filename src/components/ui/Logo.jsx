import React from 'react';

const TAMANOS = {
  sm: { icono: 'w-7 h-7', texto: 'text-xl' },
  md: { icono: 'w-8 h-8', texto: 'text-2xl' },
};

/**
 * Marca de QuizAI: el ícono (el mismo de la pestaña, public/favicon.svg) y el nombre.
 * Es solo la imagen; quien lo usa decide si va dentro de un botón o un enlace.
 * - `soloIcono`: sin el nombre (el menú lateral contraído).
 * - `claro`: nombre en blanco, para fondos oscuros.
 */
function Logo({ tamano = 'md', soloIcono = false, claro = false, className = '' }) {
  const t = TAMANOS[tamano];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 64 64" className={`${t.icono} shrink-0`} aria-hidden="true" focusable="false">
        <rect width="64" height="64" rx="16" className="fill-marca-600" />
        <circle cx="30" cy="30" r="15" fill="none" stroke="#fff" strokeWidth="6" />
        <path d="M23.5 30.5l5 5 9-10" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M41 41l9 9" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      </svg>
      {soloIcono ? (
        <span className="sr-only">QuizAI</span>
      ) : (
        <span className={`${t.texto} font-extrabold tracking-tight ${claro ? 'text-white' : 'text-marca-700 dark:text-marca-300'}`}>
          Quiz<span className={claro ? 'text-marca-200' : 'text-marca-500 dark:text-marca-400'}>AI</span>
        </span>
      )}
    </span>
  );
}

export default Logo;
