import React from 'react';
import { textoPaginas } from '../../utils/fuente';

/**
 * Cita del PDF del que salió la pregunta (`fuente: { texto, pagina, pagina_fin }`).
 * - `fallo`: el estudiante respondió mal; el título invita a repasar.
 * - `onCambiar` / `onQuitar`: modo edición del docente (el texto se puede corregir o quitar).
 */
function FuenteDocumento({ fuente, fallo = false, onCambiar, onQuitar, className = '' }) {
  if (!fuente) return null;
  const editable = !!onCambiar;
  const titulo = editable
    ? 'Cita del material (la ve el estudiante al entregar)'
    : fallo ? 'Revisa esto en tu material' : 'En tu material';

  return (
    <figure className={`rounded-xl p-4 border bg-sky-50 border-sky-100 dark:bg-sky-900/20 dark:border-sky-800/50 ${className}`}>
      <figcaption className="flex items-center gap-2 mb-2 text-sm font-bold text-sky-800 dark:text-sky-300">
        <span className="material-symbols-outlined text-[18px]">menu_book</span>
        <span className="flex-1">{titulo} <span className="font-medium text-sky-600 dark:text-sky-400">({textoPaginas(fuente)})</span></span>
        {onQuitar && (
          <button type="button" onClick={onQuitar} title="Quitar la cita" className="flex items-center text-sky-500 hover:text-red-600 dark:hover:text-red-400 bg-transparent border-none cursor-pointer outline-none p-0">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </figcaption>
      {editable ? (
        <textarea
          value={fuente.texto}
          onChange={(e) => onCambiar({ ...fuente, texto: e.target.value })}
          aria-label="Texto de la cita"
          className="w-full p-3 border border-sky-200 dark:border-sky-800 rounded-lg text-sm text-sky-950 dark:text-sky-100 bg-white dark:bg-gray-900 outline-none focus:ring-2 focus:ring-sky-400 resize-y min-h-[70px]"
        />
      ) : (
        <blockquote className="text-sm leading-relaxed text-sky-950 dark:text-sky-100 border-l-2 border-sky-300 dark:border-sky-700 pl-3 italic whitespace-pre-line">
          {fuente.texto}
        </blockquote>
      )}
    </figure>
  );
}

export default FuenteDocumento;
