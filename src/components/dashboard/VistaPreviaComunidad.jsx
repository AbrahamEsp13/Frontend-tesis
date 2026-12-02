import React, { useEffect, useId, useState } from 'react';
import Modal from '../ui/Modal';
import { ElegirEstrellas, PromedioEstrellas } from '../ui/Estrellas';
import { valorarExamenComunidad, verExamenComunidad } from '../../api/cuestionarios';
import { buscarComplejidad } from '../../utils/complejidad';
import { nombreNivel, textoCopias } from '../../utils/comunidad';
import { esCorta, nombreTipo } from '../../utils/tipos';

/**
 * Docente: un examen de la Comunidad completo (con clave) para decidir si guardar una copia (4.4).
 * Si no es suyo, puede valorarlo; `alValorar(id, valoracion)` actualiza la tarjeta en la lista.
 */
function VistaPreviaComunidad({ tarjeta, cerrar, clonar, alValorar }) {
  const id = useId();
  const [examen, setExamen] = useState(null);
  const [error, setError] = useState(null);
  const [valoracion, setValoracion] = useState(tarjeta.valoracion);
  const [guardandoValoracion, setGuardandoValoracion] = useState(false);
  const [errorValoracion, setErrorValoracion] = useState(null);
  const [clonando, setClonando] = useState(false);

  useEffect(() => {
    let vigente = true;
    verExamenComunidad(tarjeta.id)
      .then((datos) => { if (vigente) setExamen(datos); })
      .catch((err) => { if (vigente) setError(err.message); });
    return () => { vigente = false; };
  }, [tarjeta.id]);

  const valorar = async (estrellas) => {
    setGuardandoValoracion(true);
    setErrorValoracion(null);
    try {
      const { valoracion: nueva } = await valorarExamenComunidad(tarjeta.id, estrellas);
      setValoracion(nueva);
      alValorar(tarjeta.id, nueva);
    } catch (err) {
      setErrorValoracion(err.message);
    } finally {
      setGuardandoValoracion(false);
    }
  };

  const guardarCopia = async () => {
    setClonando(true);
    await clonar(tarjeta); // si sale bien, navega al historial
    setClonando(false);
  };

  const complejidad = buscarComplejidad(tarjeta.complejidad);
  const nivel = nombreNivel(tarjeta.nivel_educativo);

  return (
    <Modal abierto ancho="xl" className="rounded-3xl p-6 sm:p-8" aria-labelledby={`${id}-titulo`}>
      <div onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
        <div className="flex items-start justify-between gap-4 mb-2">
          <h3 id={`${id}-titulo`} className="text-2xl font-bold text-gray-900 dark:text-white m-0">{tarjeta.nombre_examen}</h3>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="p-1 rounded-lg bg-transparent border-none cursor-pointer text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 m-0 mb-3">
          Por {tarjeta.autor} · {[tarjeta.materia, nivel, complejidad?.nombre].filter(Boolean).join(' · ') || 'Sin materia'} · {tarjeta.num_preguntas} preguntas
          {tarjeta.veces_clonado > 0 && ` · ${textoCopias(tarjeta.veces_clonado)}`}
        </p>
        {tarjeta.descripcion && <p className="text-gray-700 dark:text-gray-300 m-0 mb-4">{tarjeta.descripcion}</p>}

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 mb-6 rounded-2xl bg-gray-50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700">
          <PromedioEstrellas promedio={valoracion.promedio} total={valoracion.total} />
          {tarjeta.es_propio ? (
            <span className="text-sm text-gray-500 dark:text-gray-400">Es tu examen: lo valoran otros docentes.</span>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-gray-700 dark:text-gray-200">Tu valoración:</span>
              <ElegirEstrellas valor={valoracion.mia} onCambiar={valorar} deshabilitado={guardandoValoracion} />
            </div>
          )}
          {errorValoracion && <p className="w-full text-sm font-bold text-red-600 dark:text-red-400 m-0" role="alert">{errorValoracion}</p>}
        </div>

        {error ? (
          <p className="text-red-600 dark:text-red-400 font-bold" role="alert">{error}</p>
        ) : !examen ? (
          <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 font-bold py-10 justify-center">
            <span className="material-symbols-outlined animate-spin" aria-hidden="true">sync</span> Cargando preguntas...
          </div>
        ) : (
          <ol className="space-y-4 p-0 m-0 list-none">
            {examen.preguntas.map((pregunta, i) => (
              <li key={pregunta.id || i} className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                <div className="flex items-baseline justify-between gap-3 mb-2">
                  <p className="font-bold text-gray-900 dark:text-white m-0">{i + 1}. {pregunta.pregunta}</p>
                  <span className="text-xs font-bold text-gray-400 dark:text-gray-500 whitespace-nowrap">{nombreTipo(pregunta)}</span>
                </div>
                {esCorta(pregunta) ? (
                  <p className="text-sm text-gray-700 dark:text-gray-300 m-0">
                    <span className="font-bold text-green-700 dark:text-green-400">Respuesta modelo:</span> {pregunta.respuesta_correcta}
                  </p>
                ) : (
                  <ul className="space-y-1 p-0 m-0 list-none">
                    {(pregunta.opciones || []).map((opcion, j) => {
                      const correcta = opcion === pregunta.respuesta_correcta;
                      return (
                        <li key={j} className={`flex items-start gap-2 text-sm ${correcta ? 'text-green-700 dark:text-green-400 font-bold' : 'text-gray-600 dark:text-gray-300'}`}>
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{correcta ? 'check_circle' : 'radio_button_unchecked'}</span>
                          <span>{opcion}{correcta && <span className="sr-only"> (correcta)</span>}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {pregunta.justificacion_pedagogica && pregunta.justificacion_pedagogica !== '...' && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 mb-0">{pregunta.justificacion_pedagogica}</p>
                )}
              </li>
            ))}
          </ol>
        )}

        <div className="flex gap-3 mt-8">
          <button type="button" onClick={cerrar} className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            Cerrar
          </button>
          <button type="button" onClick={guardarCopia} disabled={clonando} className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-60 flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">content_copy</span>
            {clonando ? 'Guardando...' : 'Guardar una copia'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default VistaPreviaComunidad;
