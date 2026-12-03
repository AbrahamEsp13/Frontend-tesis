import React from 'react';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { APROBATORIA, formatearFecha } from '../../utils/estadisticas';

const colorNota = (c) => (c >= APROBATORIA ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400');

function Indicador({ icono, valor, etiqueta }) {
  return (
    <Tarjeta relleno="ninguno" className="p-5">
      <div className="flex items-center gap-2 text-gray-400 dark:text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">
        <span className="material-symbols-outlined text-[18px]">{icono}</span> {etiqueta}
      </div>
      <div className="text-3xl font-black text-gray-900 dark:text-white">{valor}</div>
    </Tarjeta>
  );
}

function Pendiente({ icono, color, children, accion }) {
  const colores = {
    rojo: 'text-red-600 dark:text-red-400',
    ambar: 'text-amber-600 dark:text-amber-400',
    azul: 'text-marca-600 dark:text-marca-400',
    gris: 'text-gray-500 dark:text-gray-400',
  };
  return (
    <li className="flex flex-wrap items-center gap-3 py-3 border-t border-gray-100 dark:border-gray-700 first:border-t-0">
      <span className={`material-symbols-outlined ${colores[color]}`}>{icono}</span>
      <span className="flex-1 min-w-[12rem] text-sm text-gray-700 dark:text-gray-200">{children}</span>
      {accion}
    </li>
  );
}

/**
 * Pantalla de inicio del docente: qué atender (exámenes que nadie ve, reportes, borradores,
 * clases sin estudiantes), las últimas entregas y el promedio de cada clase.
 */
function VistaInicioDocente({ nombre, creditos, resumen, error, ir, verResultados, revisarIntento, abrirBorrador, publicar }) {
  if (!resumen) {
    return error ? (
      <Tarjeta relleno="ninguno" className="p-10 text-center text-red-600 dark:text-red-400 font-bold">{error}</Tarjeta>
    ) : (
      <Tarjeta relleno="ninguno" className="flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20">
        <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando tu inicio...
      </Tarjeta>
    );
  }

  const { entregas_recientes: entregas, borradores, publicados_sin_clase: sinClase, clases, reportes } = resumen;
  const clasesVacias = clases.filter((c) => c.num_estudiantes === 0);
  const hayPendientes = sinClase.length || reportes.length || borradores.length || clasesVacias.length;

  return (
    <div>
      {/* CABECERA */}
      <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Hola{nombre ? `, ${nombre}` : ''}</h2>
          <p className="text-gray-500 dark:text-gray-400">Esto es lo que pasa en tus clases.</p>
        </div>
        <Boton icono="add_circle" onClick={() => ir('nuevo')}>
          Crear cuestionario
        </Boton>
      </div>

      {/* INDICADORES */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Indicador icono="generating_tokens" etiqueta="Créditos IA hoy" valor={creditos ?? '—'} />
        <Indicador icono="quiz" etiqueta="Exámenes" valor={resumen.total_examenes} />
        <Indicador icono="school" etiqueta="Clases" valor={clases.length} />
        <Indicador icono="groups" etiqueta="Estudiantes" valor={clases.reduce((suma, c) => suma + c.num_estudiantes, 0)} />
      </div>

      {resumen.total_examenes === 0 && clases.length === 0 ? (
        <Tarjeta relleno="ninguno" className="p-10 text-center">
          <span className="material-symbols-outlined text-5xl text-marca-500 mb-3">rocket_launch</span>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Empieza en tres pasos</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto mb-6">
            Sube un PDF para generar tu primer cuestionario, crea una clase y comparte su código con tus estudiantes. Al publicar el examen eliges las clases que lo verán.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Boton onClick={() => ir('nuevo')}>Crear cuestionario</Boton>
            <Boton variante="secundario" onClick={() => ir('clases')}>Crear una clase</Boton>
          </div>
        </Tarjeta>
      ) : (
        <>
          {/* PENDIENTES */}
          {hayPendientes > 0 && (
            <Tarjeta como="section" className="mb-6" aria-labelledby="titulo-pendientes">
              <h3 id="titulo-pendientes" className="text-xl font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-500">task_alt</span> Para atender
              </h3>
              <ul>
                {sinClase.map((ex) => (
                  <Pendiente key={`sc-${ex.id}`} icono="visibility_off" color="rojo"
                    accion={<Boton variante="texto" tamano="sm" onClick={() => publicar(ex.id)}>Asignar a una clase</Boton>}>
                    <strong>{ex.nombre_examen}</strong> está publicado pero no está asignado a ninguna clase: ningún estudiante lo ve.
                  </Pendiente>
                ))}
                {reportes.map((r) => (
                  <Pendiente key={`r-${r.cuestionario_id}`} icono="flag" color="ambar"
                    accion={<Boton variante="texto" tamano="sm" onClick={() => verResultados(r.cuestionario_id)}>Revisar</Boton>}>
                    {r.reportes === 1 ? '1 pregunta reportada' : `${r.reportes} reportes de preguntas`} en <strong>{r.nombre_examen}</strong>.
                  </Pendiente>
                ))}
                {borradores.slice(0, 5).map((ex) => (
                  <Pendiente key={`b-${ex.id}`} icono="edit_document" color="azul"
                    accion={(
                      <span className="flex gap-4">
                        <Boton variante="texto" tamano="sm" onClick={() => abrirBorrador(ex.id)}>Revisar</Boton>
                        <Boton variante="texto" tamano="sm" onClick={() => publicar(ex.id)}>Publicar</Boton>
                      </span>
                    )}>
                    Borrador: <strong>{ex.nombre_examen}</strong> <span className="text-gray-400">· {ex.num_preguntas} preguntas</span>
                  </Pendiente>
                ))}
                {borradores.length > 5 && (
                  <Pendiente icono="more_horiz" color="gris" accion={<Boton variante="texto" tamano="sm" onClick={() => ir('historial')}>Ver todos</Boton>}>
                    Y {borradores.length - 5} borradores más.
                  </Pendiente>
                )}
                {clasesVacias.map((c) => (
                  <Pendiente key={`c-${c.id}`} icono="person_add" color="gris"
                    accion={<Boton variante="texto" tamano="sm" onClick={() => ir('clases')}>Ir a Clases</Boton>}>
                    La clase <strong>{c.nombre}</strong> aún no tiene estudiantes. Comparte el código <span className="font-mono font-bold tracking-wider">{c.codigo}</span>.
                  </Pendiente>
                ))}
              </ul>
            </Tarjeta>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* ENTREGAS RECIENTES */}
            <Tarjeta como="section" aria-labelledby="titulo-entregas">
              <h3 id="titulo-entregas" className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-marca-500">inbox</span> Entregas recientes
              </h3>
              {entregas.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Todavía no hay entregas en tus exámenes.</p>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {entregas.map((e) => (
                    <li key={e.intento_id}>
                      <button onClick={() => revisarIntento(e.cuestionario_id, e.intento_id)} className="w-full flex items-center gap-3 py-3 text-left bg-transparent border-none cursor-pointer outline-none rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/40 focus-visible:ring-2 focus-visible:ring-marca-400 px-2 -mx-2">
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold text-gray-900 dark:text-white truncate">{e.nombre_estudiante}</span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{e.nombre_examen} · {formatearFecha(e.fecha)}</span>
                        </span>
                        <span className={`text-xl font-black ${colorNota(e.calificacion)}`}>{e.calificacion.toFixed(1)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Tarjeta>

            {/* CLASES */}
            <Tarjeta como="section" aria-labelledby="titulo-clases">
              <div className="flex justify-between items-center mb-4">
                <h3 id="titulo-clases" className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-marca-500">school</span> Tus clases
                </h3>
                <Boton variante="texto" tamano="sm" onClick={() => ir('clases')}>Administrar</Boton>
              </div>
              {clases.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Aún no tienes clases. <button onClick={() => ir('clases')} className="font-bold text-marca-600 dark:text-marca-400 hover:underline bg-transparent border-none cursor-pointer outline-none p-0 focus-visible:underline">Crea una</button> para que tus estudiantes vean tus exámenes.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-gray-600 dark:text-gray-300">
                    <thead>
                      <tr className="text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500">
                        <th scope="col" className="pb-2 pr-3 text-left font-bold">Clase</th>
                        <th scope="col" className="pb-2 px-3 text-right font-bold">Estudiantes</th>
                        <th scope="col" className="pb-2 px-3 text-right font-bold">Exámenes</th>
                        <th scope="col" className="pb-2 pl-3 text-right font-bold" title="Mejor intento de cada estudiante en cada examen de la clase">Promedio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clases.map((c) => (
                        <tr key={c.id} className="border-t border-gray-100 dark:border-gray-700">
                          <th scope="row" className="py-2.5 pr-3 text-left font-bold text-gray-800 dark:text-gray-100">{c.nombre}</th>
                          <td className="py-2.5 px-3 text-right tabular-nums">{c.num_estudiantes}</td>
                          <td className="py-2.5 px-3 text-right tabular-nums">{c.num_cuestionarios}</td>
                          <td className={`py-2.5 pl-3 text-right tabular-nums font-bold ${c.promedio == null ? 'text-gray-400' : colorNota(c.promedio)}`}>
                            {c.promedio == null ? '—' : c.promedio.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Tarjeta>
          </div>
        </>
      )}
    </div>
  );
}

export default VistaInicioDocente;
