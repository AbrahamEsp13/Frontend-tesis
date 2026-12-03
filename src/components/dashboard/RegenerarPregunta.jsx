import React, { useId, useState } from 'react';
import { regenerarPregunta } from '../../api/cuestionarios';
import FuenteDocumento from '../ui/FuenteDocumento';
import Boton from '../ui/Boton';
import Campo from '../ui/Campo';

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
      <Boton variante="contornoIa" icono="autorenew" onClick={() => setAbierto(true)}>
        Regenerar con IA
      </Boton>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-900/10 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h4 className="flex items-center gap-2 font-bold text-purple-800 dark:text-purple-300 text-sm">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">autorenew</span>
          {propuesta ? 'Propuesta de la IA' : 'Regenerar esta pregunta'}
        </h4>
        <Boton variante="sutil" tamano="sm" icono="close" onClick={cerrar} aria-label="Cerrar" />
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
          <Campo
            id={`${id}-indicaciones`}
            etiqueta="Indicación para la IA (opcional)"
            tamano="sm"
            classNameContenedor="mb-3"
            value={indicaciones}
            maxLength={300}
            onChange={(e) => setIndicaciones(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!generando) generar(); } }}
            placeholder="Por ejemplo: plantéala como un caso práctico"
          />
          <Boton variante="ia" icono="auto_awesome" onClick={generar} cargando={generando} textoCargando="Generando...">
            Generar otra versión
          </Boton>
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
            <Boton variante="ia" icono="check" onClick={usar}>Usar esta</Boton>
            <Boton variante="secundario" icono="refresh" onClick={generar} disabled={restantes === 0} cargando={generando} textoCargando="Generando...">
              Otra
            </Boton>
            <Boton variante="sutil" onClick={cerrar}>Descartar</Boton>
          </div>
          {restantes !== null && <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Te quedan {restantes} regeneraciones hoy.</p>}
        </div>
      )}

      {error && <p className="mt-3 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}
    </div>
  );
}

export default RegenerarPregunta;
