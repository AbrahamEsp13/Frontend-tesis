import React, { useState } from 'react';
import { generarVariantes, quitarVariante } from '../../api/cuestionarios';
import { esCorta } from '../../utils/tipos';

const ESTADOS = {
  lista: { texto: 'Con versión equivalente', clase: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' },
  desactualizada: { texto: 'Versión desactualizada', clase: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  sin: { texto: 'Sin versión equivalente', clase: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' },
};

const boton = 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border-none disabled:opacity-60 flex items-center gap-1';

/**
 * Docente, en la vista previa (2.6): la versión equivalente de una pregunta, para revisarla,
 * regenerarla (usa el cupo diario de regeneraciones) o quitarla.
 * `estado`: 'lista' | 'desactualizada' | 'sin' (del backend: compara con la pregunta guardada).
 * `alCambiar(respuesta)`: recibe { estados, preguntas_json, ... } del backend.
 */
function VersionEquivalente({ examenId, pregunta, estado, alCambiar, notificar }) {
  const [abierta, setAbierta] = useState(false);
  const [trabajando, setTrabajando] = useState(null); // 'generar' | 'quitar'
  const variante = pregunta.variantes?.[0];
  const info = ESTADOS[estado] ?? ESTADOS.sin;

  const ejecutar = async (accion) => {
    setTrabajando(accion);
    try {
      const datos = accion === 'generar'
        ? await generarVariantes(examenId, [pregunta.id])
        : await quitarVariante(examenId, pregunta.id);
      alCambiar(datos);
      if (accion === 'generar') {
        setAbierta(true);
        notificar?.('Versión generada', `Te quedan ${datos.regeneraciones_restantes} regeneraciones hoy.`, 'exito');
      }
    } catch (err) {
      notificar?.(accion === 'generar' ? 'No se pudo generar la versión' : 'No se pudo quitar la versión', err.message, 'error');
    } finally {
      setTrabajando(null);
    }
  };

  return (
    <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`px-2 py-1 rounded-lg text-xs font-bold ${info.clase}`}>{info.texto}</span>
        {variante && (
          <button type="button" onClick={() => setAbierta((a) => !a)} aria-expanded={abierta}
            className={`${boton} bg-transparent text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30`}>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{abierta ? 'expand_less' : 'expand_more'}</span>
            {abierta ? 'Ocultar' : 'Ver versión'}
          </button>
        )}
        <span className="flex-1" />
        <button type="button" onClick={() => ejecutar('generar')} disabled={!!trabajando}
          className={`${boton} bg-indigo-600 hover:bg-indigo-700 text-white`}>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">autorenew</span>
          {trabajando === 'generar' ? 'Generando...' : estado === 'sin' ? 'Generar versión' : 'Regenerar'}
        </button>
        {variante && (
          <button type="button" onClick={() => ejecutar('quitar')} disabled={!!trabajando}
            className={`${boton} bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200`}>
            {trabajando === 'quitar' ? 'Quitando...' : 'Quitar'}
          </button>
        )}
      </div>

      {estado === 'desactualizada' && (
        <p className="text-xs text-amber-800 dark:text-amber-300 mt-2">
          Editaste la pregunta después de generar esta versión: no se usará hasta que la regeneres.
        </p>
      )}

      {abierta && variante && (
        <div className="mt-3 text-sm text-gray-800 dark:text-gray-100 space-y-2">
          <p className="font-bold">{variante.pregunta}</p>
          {esCorta(pregunta) ? (
            <p><span className="text-gray-500 dark:text-gray-400">Respuesta modelo: </span>{variante.respuesta_correcta}</p>
          ) : (
            <ul className="space-y-1">
              {variante.opciones.map((opcion, i) => (
                <li key={i} className={`flex items-center gap-2 ${i === variante.correcta ? 'font-bold text-green-700 dark:text-green-400' : ''}`}>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {i === variante.correcta ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  {opcion}
                  {i === variante.correcta && <span className="sr-only"> (correcta)</span>}
                </li>
              ))}
            </ul>
          )}
          {variante.justificacion_pedagogica && (
            <p className="text-xs text-gray-600 dark:text-gray-300">{variante.justificacion_pedagogica}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default VersionEquivalente;
