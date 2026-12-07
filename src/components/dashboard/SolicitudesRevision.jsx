import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { resolverRevision, revisionesDelExamen } from '../../api/revisiones';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import ResolverRevision from './ResolverRevision';
import { ResultadoSolicitud } from './PedirRevision';

const esCorta = (tipo) => tipo === 'respuesta_corta';

function Contexto({ s }) {
  return (
    <div className="mb-3 pb-3 border-b border-amber-200/70 dark:border-amber-800/50">
      <p className="font-bold text-gray-900 dark:text-white">
        <span className="text-marca-600 dark:text-marca-400 mr-1">Pregunta {s.indice + 1}.</span>{s.pregunta.texto}
        {s.pregunta.version_equivalente && <span className="ml-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">(versión equivalente)</span>}
      </p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-gray-700 dark:text-gray-200">
        <dt className="text-gray-500 dark:text-gray-400">Respondió:</dt>
        <dd className="m-0 font-semibold break-words">{s.respuesta_estudiante || <em className="font-normal">Sin respuesta</em>}</dd>
        <dt className="text-gray-500 dark:text-gray-400">{esCorta(s.pregunta.tipo) ? 'Respuesta modelo:' : 'Clave:'}</dt>
        <dd className="m-0 break-words">{s.pregunta.respuesta_correcta}</dd>
        {s.comentario_ia && (
          <>
            <dt className="text-gray-500 dark:text-gray-400">La IA dijo:</dt>
            <dd className="m-0 break-words">{s.comentario_ia}</dd>
          </>
        )}
      </dl>
    </div>
  );
}

/**
 * 6.8 Docente, en los resultados de un examen: las solicitudes de revisión de calificación de sus estudiantes.
 * Las pendientes se aceptan o rechazan aquí; las respondidas quedan abajo, plegadas.
 * `alResolver()` se llama después de aceptar o rechazar (la calificación del intento pudo cambiar).
 */
function SolicitudesRevision({ examenId, alResolver, revisarIntento }) {
  const [estado, setEstado] = useState({ datos: null, error: null });
  const contenedor = useRef(null);
  const location = useLocation();
  const enfocar = location.state?.seccion === 'revisiones' || new URLSearchParams(location.search).get('seccion') === 'revisiones';

  const cargar = useCallback(() => revisionesDelExamen(examenId)
    .then((datos) => setEstado({ datos, error: null }))
    .catch((err) => setEstado({ datos: null, error: err.message })), [examenId]);
  useEffect(() => { cargar(); }, [cargar]);

  const hay = !!estado.datos?.solicitudes.length;
  useEffect(() => {
    if (enfocar && hay) contenedor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [enfocar, hay]);

  if (estado.error) {
    return <Tarjeta relleno="sm" className="mb-6 text-sm font-bold text-red-600 dark:text-red-400">No se pudieron cargar las solicitudes de revisión: {estado.error}</Tarjeta>;
  }
  if (!hay) return null;

  const pendientes = estado.datos.solicitudes.filter((s) => s.estado === 'pendiente');
  const respondidas = estado.datos.solicitudes.filter((s) => s.estado !== 'pendiente');

  const resolver = async (s, datos) => {
    await resolverRevision(s.id, datos);
    await cargar();
    alResolver?.();
  };

  return (
    <Tarjeta como="section" className={`mb-6 scroll-mt-24 ${pendientes.length ? 'border-l-4 border-l-amber-500' : ''}`} aria-labelledby="titulo-revisiones">
      <div ref={contenedor} />
      <h3 id="titulo-revisiones" className="text-xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
        <span className="material-symbols-outlined text-amber-600 dark:text-amber-400" aria-hidden="true">rate_review</span>
        Solicitudes de revisión
        {pendientes.length > 0 && (
          <span className="text-sm font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            {pendientes.length} {pendientes.length === 1 ? 'pendiente' : 'pendientes'}
          </span>
        )}
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Tus estudiantes explican por qué su respuesta es válida. Al aceptar, se ajusta el puntaje de esa pregunta en su intento y se
        recalcula la calificación; en ambos casos se le avisa.
      </p>

      {pendientes.length === 0 ? (
        <p className="text-sm text-gray-700 dark:text-gray-200">No hay solicitudes pendientes.</p>
      ) : (
        <ul className="m-0 p-0 list-none space-y-4">
          {pendientes.map((s) => (
            <li key={s.id}>
              <ResolverRevision solicitud={s} puntos={s.pregunta.puntos} puntajeActual={s.puntaje_actual}
                contexto={<Contexto s={s} />} resolver={(datos) => resolver(s, datos)} />
              {revisarIntento && (
                <div className="flex justify-end mt-1">
                  <Boton variante="texto" tamano="sm" icono="visibility" onClick={() => revisarIntento(s.intento_id)}>Ver el intento completo</Boton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {respondidas.length > 0 && (
        <details className="mt-5 group">
          <summary className="cursor-pointer text-sm font-bold text-gray-600 dark:text-gray-300 select-none">
            Respondidas ({respondidas.length})
          </summary>
          <ul className="m-0 mt-3 p-0 list-none space-y-3">
            {respondidas.map((s) => (
              <li key={s.id}>
                <p className="m-0 mb-1 text-sm text-gray-700 dark:text-gray-200">
                  <strong>{s.estudiante}</strong> · Pregunta {s.indice + 1}: {s.pregunta.texto}
                </p>
                <ResultadoSolicitud solicitud={s} puntos={s.pregunta.puntos} paraDocente />
              </li>
            ))}
          </ul>
        </details>
      )}
    </Tarjeta>
  );
}

export default SolicitudesRevision;
