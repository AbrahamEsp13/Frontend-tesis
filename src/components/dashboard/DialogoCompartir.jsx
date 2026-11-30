import React, { useId, useState } from 'react';
import Modal from '../ui/Modal';
import { MAX_DESCRIPCION, NIVELES_EDUCATIVOS } from '../../utils/comunidad';

const campo = 'w-full p-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-purple-500 dark:text-white';
const etiqueta = 'block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1';
const ayuda = 'text-xs text-gray-500 dark:text-gray-400 mt-1';

/**
 * Docente: compartir un examen en la Comunidad (4.4) con su materia, nivel y descripción,
 * o actualizar esos datos y retirarlo si ya estaba compartido.
 * `compartir(datos)` y `retirar()` devuelven true si salió bien.
 */
function DialogoCompartir({ examen, cerrar, compartir, retirar }) {
  const id = useId();
  const yaCompartido = !!examen.compartido_comunidad;
  const [materia, setMateria] = useState(examen.materia || '');
  const [nivel, setNivel] = useState(examen.nivel_educativo || '');
  const [descripcion, setDescripcion] = useState(examen.descripcion_comunidad || '');
  const [confirmandoRetiro, setConfirmandoRetiro] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const ejecutar = async (accion) => {
    setEnviando(true);
    if (await accion()) cerrar();
    else setEnviando(false);
  };

  const guardar = (e) => {
    e.preventDefault();
    ejecutar(() => compartir({ materia: materia.trim(), nivelEducativo: nivel, descripcion: descripcion.trim() }));
  };

  return (
    <Modal abierto ancho="lg" className="rounded-3xl p-6 sm:p-8" aria-labelledby={`${id}-titulo`}>
      <form onSubmit={guardar} onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
        <h3 id={`${id}-titulo`} className="text-2xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-purple-500" aria-hidden="true">public</span>
          {yaCompartido ? 'En la Comunidad' : 'Compartir en la Comunidad'}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          {examen.nombre_examen || examen.nombre_documento}. Otros docentes podrán ver las preguntas con la clave,
          valorarlo y guardar una copia para editarla. Tus estudiantes, resultados y valoraciones de preguntas no se comparten.
        </p>

        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${id}-materia`} className={etiqueta}>Materia</label>
              <input id={`${id}-materia`} value={materia} maxLength={80} onChange={(e) => setMateria(e.target.value)} className={campo} placeholder="Ej. Biología" />
            </div>
            <div>
              <label htmlFor={`${id}-nivel`} className={etiqueta}>Nivel educativo</label>
              <select id={`${id}-nivel`} value={nivel} onChange={(e) => setNivel(e.target.value)} className={`${campo} cursor-pointer`}>
                <option value="">Sin especificar</option>
                {NIVELES_EDUCATIVOS.map((n) => <option key={n.valor} value={n.valor}>{n.nombre}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-descripcion`} className={etiqueta}>Descripción (opcional)</label>
            <textarea
              id={`${id}-descripcion`}
              value={descripcion}
              maxLength={MAX_DESCRIPCION}
              rows={3}
              onChange={(e) => setDescripcion(e.target.value)}
              className={`${campo} resize-none`}
              placeholder="Temas que cubre, para qué grupo lo usaste..."
            />
            <p className={ayuda}>{descripcion.length} de {MAX_DESCRIPCION} caracteres. Ayuda a que otros lo encuentren en la búsqueda.</p>
          </div>
        </div>

        {yaCompartido && (
          <div className="mt-6 p-4 rounded-xl border border-red-100 dark:border-red-900/40 bg-red-50/50 dark:bg-red-900/10">
            {confirmandoRetiro ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <p className="text-sm text-red-800 dark:text-red-300 m-0 flex-1">Dejará de aparecer para otros docentes. Las copias que ya hicieron se conservan.</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setConfirmandoRetiro(false)} className="px-4 py-2 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-bold text-sm cursor-pointer border border-gray-200 dark:border-gray-600">
                    No
                  </button>
                  <button type="button" disabled={enviando} onClick={() => ejecutar(retirar)} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-sm cursor-pointer border-none disabled:opacity-60">
                    Sí, retirar
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmandoRetiro(true)} className="flex items-center gap-2 text-sm font-bold text-red-700 dark:text-red-400 bg-transparent border-none cursor-pointer p-0 outline-none focus-visible:ring-2 focus-visible:ring-red-400 rounded">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">public_off</span> Retirar de la Comunidad
              </button>
            )}
          </div>
        )}

        <div className="flex gap-3 mt-8">
          <button type="button" onClick={cerrar} className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className="flex-1 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-purple-300 disabled:opacity-60">
            {enviando ? 'Guardando...' : yaCompartido ? 'Guardar cambios' : 'Compartir'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default DialogoCompartir;
