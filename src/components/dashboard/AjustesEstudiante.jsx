import React, { useId, useState } from 'react';
import Boton from '../ui/Boton';
import { OPCIONES_TIEMPO_EXTRA, SIN_AJUSTES } from '../../utils/ajustes';

/**
 * 6.10 Ajustes de un estudiante, editables por el docente desde la lista de la clase.
 * Valen en todos los exámenes del docente (no solo los de esta clase).
 */
function AjustesEstudiante({ estudiante, guardar, cerrar }) {
  const id = useId();
  const [ajustes, setAjustes] = useState({ ...SIN_AJUSTES, ...estudiante.ajustes });
  const [guardando, setGuardando] = useState(false);
  const cambiar = (campo, valor) => setAjustes((a) => ({ ...a, [campo]: valor }));

  const enviar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    const ok = await guardar(estudiante.id, ajustes);
    setGuardando(false);
    if (ok) cerrar();
  };

  const casilla = 'w-4 h-4 accent-marca-600 cursor-pointer';
  return (
    <form
      onSubmit={enviar}
      onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}
      className="mt-3 ml-0 sm:ml-[4.25rem] p-4 rounded-2xl border border-marca-100 dark:border-marca-800 bg-marca-50/50 dark:bg-marca-900/10 space-y-3"
      aria-label={`Ajustes de ${estudiante.nombre}`}
    >
      <div>
        <label htmlFor={`${id}-tiempo`} className="block text-sm font-bold text-gray-800 dark:text-gray-100 mb-1">Tiempo extra</label>
        <select
          id={`${id}-tiempo`}
          value={ajustes.tiempo_extra}
          onChange={(e) => cambiar('tiempo_extra', Number(e.target.value))}
          className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-marca-500"
          autoFocus
        >
          {OPCIONES_TIEMPO_EXTRA.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
        </select>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Se suma al tiempo límite de cada examen (no cambia la fecha de cierre). Si lo subes mientras responde, también se alarga su intento en curso.
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm text-gray-800 dark:text-gray-100 cursor-pointer">
        <input type="checkbox" className={`${casilla} mt-0.5`} checked={ajustes.letra_grande} onChange={(e) => cambiar('letra_grande', e.target.checked)} />
        <span><strong>Letra grande</strong> en el examen (puede volver al tamaño normal si le estorba).</span>
      </label>
      <label className="flex items-start gap-2 text-sm text-gray-800 dark:text-gray-100 cursor-pointer">
        <input type="checkbox" className={`${casilla} mt-0.5`} checked={ajustes.lectura_voz} onChange={(e) => cambiar('lectura_voz', e.target.checked)} />
        <span><strong>Lectura en voz alta</strong>: un botón en cada pregunta la lee con la voz del navegador.</span>
      </label>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Se aplican en todos tus exámenes. Solo {estudiante.nombre} y tú los ven.
      </p>
      <div className="flex gap-2 justify-end">
        <Boton variante="secundario" tamano="sm" onClick={cerrar}>Cancelar</Boton>
        <Boton type="submit" tamano="sm" cargando={guardando} textoCargando="Guardando...">Guardar ajustes</Boton>
      </div>
    </form>
  );
}

export default AjustesEstudiante;
