import React, { useId, useState } from 'react';
import { regenerarPregunta } from '../../api/cuestionarios';
import FuenteDocumento from '../ui/FuenteDocumento';

// Deben coincidir con Motivo en el backend (regeneracion.py)
const MOTIVOS = [
  { valor: 'ambigua', texto: 'Ambigua' },
  { valor: 'demasiado_facil', texto: 'Muy fácil' },
  { valor: 'demasiado_dificil', texto: 'Muy difícil' },
  { valor: 'fuera_del_tema', texto: 'Fuera del tema' },
  { valor: 'clave_incorrecta', texto: 'Clave dudosa' },
];

const chip = 'py-1.5 px-3 rounded-full border-2 text-xs font-bold cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-purple-400';

/**
 * Docente, en modo edición: pide a la IA otra versión de la pregunta (4.3) a partir del mismo
 * fragmento del PDF. Muestra la propuesta y solo la aplica si el docente pulsa "Usar esta";
 * el examen se guarda después con el botón Guardar, como cualquier otro cambio.
 */
function RegenerarPregunta({ examenId, pregunta, reemplazar }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState(null);
  const [indicaciones, setIndicaciones] = useState('');
  const [generando, setGenerando] = useState(false);
  const [propuesta, setPropuesta] = useState(null);
  const [restantes, setRestantes] = useState(null);
  const [error, setError] = useState(null);

  const cerrar = () => {
    setAbierto(false);
    setPropuesta(null);
    setError(null);
  };

  const generar = async () => {
    setGenerando(true);
    setError(null);
    try {
      const datos = await regenerarPregunta(examenId, pregunta, { motivo, indicaciones: indicaciones.trim() || null });
      setPropuesta(datos.pregunta);
      setRestantes(datos.regeneraciones_restantes);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerando(false);
    }
  };

  const usar = () => {
    reemplazar(propuesta);
    cerrar();
    setMotivo(null);
    setIndicaciones('');
  };

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="flex items-center gap-1.5 py-2 px-3.5 rounded-lg border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 text-sm font-bold cursor-pointer bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-purple-400">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">autorenew</span> Regenerar con IA
      </button>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-900/10 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h4 className="flex items-center gap-2 font-bold text-purple-800 dark:text-purple-300 text-sm">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">autorenew</span>
          {propuesta ? 'Propuesta de la IA' : 'Regenerar esta pregunta'}
        </h4>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex text-purple-400 hover:text-purple-700 bg-transparent border-none cursor-pointer p-0">
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {!propuesta ? (
        <>
          <p className="text-xs text-gray-600 dark:text-gray-300 mb-3">
            La IA escribe otra pregunta sobre el mismo fragmento de tu material. No gasta créditos
            {restantes !== null ? ` (te quedan ${restantes} regeneraciones hoy)` : ' (hasta 10 por día)'}.
          </p>
          <div role="group" aria-label="¿Qué tenía de malo?" className="flex flex-wrap gap-2 mb-3">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 self-center mr-1">¿Qué tenía de malo? (opcional)</span>
            {MOTIVOS.map((m) => (
              <button
                key={m.valor}
                type="button"
                aria-pressed={motivo === m.valor}
                onClick={() => setMotivo(motivo === m.valor ? null : m.valor)}
                className={`${chip} ${motivo === m.valor ? 'border-purple-500 bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200' : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
              >
                {m.texto}
              </button>
            ))}
          </div>
          <label htmlFor={`${id}-indicaciones`} className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Indicación para la IA (opcional)</label>
          <input
            id={`${id}-indicaciones`}
            value={indicaciones}
            maxLength={300}
            onChange={(e) => setIndicaciones(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!generando) generar(); } }}
            placeholder="Por ejemplo: plantéala como un caso práctico"
            className="w-full p-2.5 mb-3 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:border-purple-500 dark:text-white"
          />
          <button type="button" onClick={generar} disabled={generando} className="flex items-center gap-2 py-2 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-sm cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-purple-300 disabled:opacity-60 disabled:cursor-wait">
            <span className={`material-symbols-outlined text-[18px] ${generando ? 'animate-spin' : ''}`} aria-hidden="true">{generando ? 'progress_activity' : 'auto_awesome'}</span>
            {generando ? 'Generando...' : 'Generar otra versión'}
          </button>
        </>
      ) : (
        <div aria-live="polite">
          <p className="font-bold text-gray-900 dark:text-white mb-3">{propuesta.pregunta}</p>
          <ul className="space-y-1.5 mb-3">
            {propuesta.opciones.map((opcion) => {
              const correcta = opcion === propuesta.respuesta_correcta;
              return (
                <li key={opcion} className={`flex items-center gap-2 text-sm p-2 rounded-lg border ${correcta ? 'border-green-400 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-bold' : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800'}`}>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{correcta ? 'check_circle' : 'radio_button_unchecked'}</span>
                  {opcion}
                  {correcta && <span className="sr-only"> (respuesta correcta)</span>}
                </li>
              );
            })}
          </ul>
          {propuesta.opciones.length === 0 && (
            <p className="text-sm p-2 rounded-lg border border-green-400 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 mb-3">
              <span className="font-bold">Respuesta modelo:</span> {propuesta.respuesta_correcta}
            </p>
          )}
          {propuesta.justificacion_pedagogica && (
            <p className="text-xs text-yellow-900 dark:text-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-2.5 mb-3">{propuesta.justificacion_pedagogica}</p>
          )}
          <FuenteDocumento fuente={propuesta.fuente} className="mb-3" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={usar} className="flex items-center gap-1.5 py-2 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-sm cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-purple-300">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check</span> Usar esta
            </button>
            <button type="button" onClick={generar} disabled={generando || restantes === 0} className="flex items-center gap-1.5 py-2 px-4 bg-white dark:bg-gray-800 border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 rounded-lg font-bold text-sm cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-purple-400 disabled:opacity-50">
              <span className={`material-symbols-outlined text-[18px] ${generando ? 'animate-spin' : ''}`} aria-hidden="true">{generando ? 'progress_activity' : 'refresh'}</span>
              {generando ? 'Generando...' : 'Otra'}
            </button>
            <button type="button" onClick={cerrar} className="py-2 px-4 bg-transparent text-gray-600 dark:text-gray-300 rounded-lg font-bold text-sm cursor-pointer border-none outline-none hover:underline">
              Descartar
            </button>
          </div>
          {restantes !== null && <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Te quedan {restantes} regeneraciones hoy.</p>}
        </div>
      )}

      {error && <p className="mt-3 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}
    </div>
  );
}

export default RegenerarPregunta;
