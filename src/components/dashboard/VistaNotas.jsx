import React, { useEffect, useState } from 'react';
import { misNotas } from '../../api/notas';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { TextoNota } from '../ui/NotaPersonal';
import { EsqueletoLista } from '../ui/Esqueleto';
import { formatearFecha } from '../../utils/estadisticas';

/**
 * 6.7 Mis notas: las notas personales del estudiante, por examen (el de la nota más reciente primero), con la
 * pregunta y un enlace a la revisión de su último intento para editarlas.
 */
function VistaNotas({ volver, revisar }) {
  const [estado, setEstado] = useState({ datos: null, error: null });

  useEffect(() => {
    let vigente = true;
    misNotas()
      .then((datos) => { if (vigente) setEstado({ datos, error: null }); })
      .catch((err) => { if (vigente) setEstado({ datos: null, error: err.message }); });
    return () => { vigente = false; };
  }, []);

  const { datos, error } = estado;
  const total = datos?.examenes.reduce((suma, e) => suma + e.notas.length, 0) ?? 0;

  return (
    <div className="max-w-3xl mx-auto pb-16">
      <button onClick={volver} className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-marca-600 bg-transparent border-none cursor-pointer outline-none p-0 mb-3">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span> Mis Resultados
      </button>
      <Tarjeta className="mb-6">
        <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Mis notas</h2>
        <p className="text-gray-500 dark:text-gray-400">
          Lo que anotaste en las preguntas de tus evaluaciones. Solo tú las ves; para agregar o editar una, abre la revisión del examen.
        </p>
      </Tarjeta>

      {error ? (
        <Tarjeta relleno="ninguno" className="p-10 text-center text-red-600 dark:text-red-400 font-bold">{error}</Tarjeta>
      ) : !datos ? (
        <EsqueletoLista texto="Cargando tus notas..." />
      ) : total === 0 ? (
        <Tarjeta relleno="ninguno" className="flex flex-col items-center text-center p-16">
          <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4" aria-hidden="true">edit_note</span>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aún no tienes notas</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md">
            En la revisión de cualquier evaluación, pulsa «Agregar nota» en una pregunta para guardar lo que quieras recordar.
          </p>
        </Tarjeta>
      ) : (
        <div className="space-y-6">
          {datos.examenes.map((examen) => (
            <Tarjeta como="section" key={examen.id} aria-labelledby={`notas-examen-${examen.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <h3 id={`notas-examen-${examen.id}`} className="text-xl font-bold text-gray-900 dark:text-white">{examen.nombre_examen}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {examen.materia || 'Materia General'} · {examen.notas.length} {examen.notas.length === 1 ? 'nota' : 'notas'}
                  </p>
                </div>
                <Boton variante="secundario" tamano="sm" icono="visibility" onClick={() => revisar(examen.intento_id)}>Abrir la revisión</Boton>
              </div>
              <ol className="m-0 p-0 list-none space-y-4">
                {examen.notas.map((nota) => (
                  <li key={nota.indice}>
                    <p className="m-0 mb-1.5 font-semibold text-gray-900 dark:text-white">
                      <span className="text-marca-600 dark:text-marca-400 mr-2">Pregunta {nota.numero}.</span>{nota.pregunta}
                    </p>
                    <TextoNota texto={nota.texto} />
                    <p className="m-0 mt-1 text-xs text-gray-500 dark:text-gray-400">Actualizada el {formatearFecha(nota.fecha)}</p>
                  </li>
                ))}
              </ol>
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}

export default VistaNotas;
