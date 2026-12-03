import React from 'react';
import { estadoCorta } from '../../utils/tipos';

const MAX_TEXTO = 1000; // = respuestas_cortas.MAX_TEXTO en el backend

/**
 * Pregunta de respuesta corta (4.2).
 * modo:
 * - 'responder': el estudiante escribe (onCambiar).
 * - 'editar': el docente edita la respuesta modelo (onCambiarModelo).
 * - 'vista': el docente ve la respuesta modelo (vista previa).
 * - 'corregida': lo que escribió, cómo se calificó (corta = { puntaje, comentario, estado }) y la respuesta modelo.
 * - 'sin_correccion': solo lo que escribió (el docente no muestra las respuestas).
 */
function RespuestaCorta({ id, pregunta, modo, valor = '', onCambiar, onCambiarModelo, corta, deshabilitado = false }) {
  if (modo === 'responder') {
    return (
      <div>
        <textarea
          id={id}
          value={valor}
          maxLength={MAX_TEXTO}
          rows={3}
          disabled={deshabilitado}
          onChange={(e) => onCambiar(e.target.value)}
          placeholder="Escribe tu respuesta..."
          className="w-full p-4 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 outline-none focus:border-marca-500 focus-visible:ring-2 focus-visible:ring-marca-400 resize-y"
        />
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 text-right">{valor.length}/{MAX_TEXTO}</p>
      </div>
    );
  }

  if (modo === 'editar') {
    return (
      <div>
        <label htmlFor={id} className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1">Respuesta modelo (con ella se califica)</label>
        <textarea
          id={id}
          value={pregunta.respuesta_correcta ?? ''}
          rows={2}
          onChange={(e) => onCambiarModelo(e.target.value)}
          className="w-full p-3 rounded-xl border border-green-300 dark:border-green-700 bg-green-50/40 dark:bg-green-900/10 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-green-500 resize-y"
        />
      </div>
    );
  }

  const modelo = (
    <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-3">
      <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1">Respuesta modelo</p>
      <p className="text-sm text-green-900 dark:text-green-200">{pregunta.respuesta_correcta}</p>
    </div>
  );

  if (modo === 'vista') return modelo;

  const estado = modo === 'corregida' ? estadoCorta(corta) : null;
  return (
    <div className="space-y-3">
      <div className="rounded-xl border-2 border-gray-200 dark:border-gray-600 p-3">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">Tu respuesta</p>
        <p className="text-gray-900 dark:text-gray-100 whitespace-pre-line">{valor || <span className="italic text-gray-400">(sin respuesta)</span>}</p>
      </div>
      {estado && (
        <div>
          <p className={`flex items-center gap-1.5 text-sm font-bold ${estado.clase}`}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{estado.icono}</span>
            {estado.texto}
            {corta.estado !== 'pendiente' && <span className="font-normal text-gray-500 dark:text-gray-400">({corta.puntaje === 0.5 ? '½' : corta.puntaje} de 1)</span>}
            {corta.estado === 'docente' && <span className="font-normal text-gray-500 dark:text-gray-400"> · calificada por tu docente</span>}
          </p>
          {corta.estado === 'pendiente' && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">Tu docente la calificará; por ahora no suma puntos.</p>}
          {corta.comentario && <p className="text-sm text-gray-700 dark:text-gray-200 mt-1">{corta.comentario}</p>}
        </div>
      )}
      {modo === 'corregida' && modelo}
    </div>
  );
}

export default RespuestaCorta;
