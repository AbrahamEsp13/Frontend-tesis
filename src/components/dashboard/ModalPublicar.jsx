import React, { useEffect, useId, useState } from 'react';
import Modal from '../ui/Modal';
import { listarClases, crearClase } from '../../api/clases';
import { clasesDeCuestionario } from '../../api/cuestionarios';

const campo = 'flex-1 min-w-0 p-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 text-gray-900 dark:text-white';

/**
 * Publicar y asignar en un paso: el docente marca las clases que verán el examen.
 * Las que ya tenía asignadas aparecen marcadas; desmarcar una la quita al publicar.
 * Si no tiene clases, puede crear una aquí mismo.
 * onPublicar(claseIds) recibe los ids elegidos (al menos uno).
 */
function ModalPublicar({ cuestionarioId, onPublicar, onCancelar }) {
  const idTitulo = useId();
  const [clases, setClases] = useState(null); // null mientras carga
  const [elegidas, setElegidas] = useState(() => new Set());
  const [error, setError] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [nombreNueva, setNombreNueva] = useState('');
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    let vigente = true;
    Promise.all([listarClases(), clasesDeCuestionario(cuestionarioId)])
      .then(([lista, asignadas]) => {
        if (!vigente) return;
        setClases(lista);
        setElegidas(new Set(asignadas));
        setMostrarFormulario(lista.length === 0);
      })
      .catch((err) => {
        if (!vigente) return;
        setClases([]);
        setError(err.message);
      });
    return () => { vigente = false; };
  }, [cuestionarioId]);

  const alternar = (id) => {
    setElegidas((anteriores) => {
      const nuevas = new Set(anteriores);
      if (nuevas.has(id)) nuevas.delete(id);
      else nuevas.add(id);
      return nuevas;
    });
  };

  const crear = async (e) => {
    e.preventDefault();
    const nombre = nombreNueva.trim();
    if (!nombre || creando) return;
    setCreando(true);
    setError('');
    try {
      const { clase } = await crearClase({ nombre, descripcion: null });
      setClases((lista) => [clase, ...(lista || [])]);
      setElegidas((anteriores) => new Set(anteriores).add(clase.id));
      setNombreNueva('');
      setMostrarFormulario(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreando(false);
    }
  };

  const cargando = clases === null;
  const puedePublicar = elegidas.size > 0 && !cargando && !creando;

  return (
    <Modal abierto ancho="md" className="rounded-2xl p-8 dark:bg-gray-800 dark:border-gray-700" aria-labelledby={idTitulo}>
      <div className="flex items-center justify-center mx-auto rounded-full w-16 h-16 mb-4 bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
        <span className="material-symbols-outlined text-3xl">rocket_launch</span>
      </div>
      <h3 id={idTitulo} className="text-xl font-bold mb-2 text-center text-gray-900 dark:text-white">Publicar evaluación</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">
        Elige las clases que la verán. Mientras esté publicada <strong className="text-gray-700 dark:text-gray-200">no podrás editarla</strong>.
      </p>

      {cargando ? (
        <p className="flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400 py-6">
          <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span> Cargando tus clases...
        </p>
      ) : (
        <>
          {clases.length > 0 && (
            <fieldset className="mb-4">
              <legend className="sr-only">Clases</legend>
              <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {clases.map((clase) => {
                  const marcada = elegidas.has(clase.id);
                  return (
                    <li key={clase.id}>
                      <label className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${marcada ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'}`}>
                        <input type="checkbox" checked={marcada} onChange={() => alternar(clase.id)} className="w-5 h-5 accent-blue-600 cursor-pointer" />
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold text-gray-900 dark:text-white truncate">{clase.nombre}</span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">
                            {clase.num_estudiantes === 1 ? '1 estudiante' : `${clase.num_estudiantes ?? 0} estudiantes`}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          )}

          {mostrarFormulario ? (
            <form onSubmit={crear} className="mb-4">
              {clases.length === 0 && (
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  Aún no tienes clases. Crea una para publicar; después comparte su código con tus estudiantes desde la sección Clases.
                </p>
              )}
              <div className="flex gap-2">
                <input
                  className={campo}
                  placeholder="Nombre de la clase (p. ej. Programación 3A)"
                  aria-label="Nombre de la nueva clase"
                  value={nombreNueva}
                  maxLength={100}
                  onChange={(e) => setNombreNueva(e.target.value)}
                  autoFocus
                />
                <button type="submit" disabled={!nombreNueva.trim() || creando} className="px-4 rounded-xl bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 font-bold text-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed border-none outline-none">
                  {creando ? 'Creando...' : 'Crear'}
                </button>
              </div>
            </form>
          ) : (
            <button type="button" onClick={() => setMostrarFormulario(true)} className="flex items-center gap-1.5 mb-4 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline bg-transparent border-none cursor-pointer outline-none p-0">
              <span className="material-symbols-outlined text-[18px]">add</span> Nueva clase
            </button>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg p-3 mb-4">
          <span className="material-symbols-outlined text-[18px]">error</span> {error}
        </p>
      )}

      <div className="flex gap-3">
        <button type="button" onClick={onCancelar} className="flex-1 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer transition-colors border-none outline-none">
          Cancelar
        </button>
        <button type="button" onClick={() => onPublicar([...elegidas])} disabled={!puedePublicar} className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md cursor-pointer transition-colors border-none outline-none disabled:opacity-40 disabled:cursor-not-allowed">
          {elegidas.size > 1 ? `Publicar en ${elegidas.size} clases` : 'Publicar'}
        </button>
      </div>
    </Modal>
  );
}

export default ModalPublicar;
