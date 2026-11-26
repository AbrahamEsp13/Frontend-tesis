import React, { useMemo, useState } from 'react';
import {
  APROBATORIA, TODAS_LAS_CLASES, SIN_CLASE, filtrarPorClase,
  resumenPorEstudiante, resumenGeneral, estadisticasPorPregunta, hayFalsaSeguridad, analisisDePreguntas,
  formatearTiempo, formatearFecha, exportarResultadosCSV, cortasPorRevisar,
} from '../../utils/estadisticas';
import { textoMotivo } from '../../utils/reportes';
import { esCorta } from '../../utils/tipos';

const tarjeta = 'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors';

const colorCalificacion = (c) => (c >= APROBATORIA ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400');

const colorAcierto = (p) => (p >= 70 ? 'bg-green-500' : p >= 40 ? 'bg-yellow-400' : 'bg-red-500');

function Indicador({ icono, valor, etiqueta, detalle }) {
  return (
    <div className={`${tarjeta} p-5`}>
      <div className="flex items-center gap-2 text-gray-400 dark:text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">
        <span className="material-symbols-outlined text-[18px]">{icono}</span> {etiqueta}
      </div>
      <div className="text-3xl font-black text-gray-900 dark:text-white">{valor}</div>
      {detalle && <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{detalle}</div>}
    </div>
  );
}

function Insignia({ icono, color, children, title }) {
  const colores = {
    rojo: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800/50',
    ambar: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800/50',
    gris: 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-700/50 dark:text-gray-300 dark:border-gray-600',
  };
  return (
    <span title={title} className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${colores[color]}`}>
      <span className="material-symbols-outlined text-[15px]">{icono}</span> {children}
    </span>
  );
}

/** Reportes de los estudiantes sobre una pregunta, con la opción de descartarlos. */
function ListaReportes({ reportes, textoActual, descartar }) {
  const [descartando, setDescartando] = useState(null);
  const [error, setError] = useState('');

  const quitar = async (id) => {
    setDescartando(id);
    setError('');
    const mensaje = await descartar(id);
    if (mensaje) setError(mensaje);
    setDescartando(null);
  };

  return (
    <div className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-900/10 p-4">
      <h4 className="flex items-center gap-1.5 text-sm font-bold text-amber-800 dark:text-amber-300 mb-2">
        <span className="material-symbols-outlined text-[18px]">flag</span> Reportes de estudiantes
      </h4>
      <ul className="space-y-3">
        {reportes.map((r) => (
          <li key={r.id} className="flex items-start gap-3 text-sm">
            <div className="flex-1 min-w-0">
              <p className="font-bold text-gray-800 dark:text-gray-100">{textoMotivo(r.motivo)}</p>
              {r.comentario && <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line">"{r.comentario}"</p>}
              <p className="text-xs text-gray-400 dark:text-gray-500">{r.nombre_estudiante} · {formatearFecha(r.fecha)}</p>
              {r.texto_pregunta !== textoActual && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  La pregunta cambió desde este reporte. Decía: <em>{r.texto_pregunta}</em>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => quitar(r.id)}
              disabled={descartando === r.id}
              className="text-xs font-bold text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 bg-transparent border-none cursor-pointer outline-none p-0 disabled:opacity-50"
            >
              {descartando === r.id ? 'Descartando...' : 'Descartar'}
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400 mt-2">{error}</p>}
    </div>
  );
}

function VistaResultados({
  examen, intentos: todosLosIntentos, clases, reportes = [], practicas = {}, cargando, error, recargar, volver,
  revisarIntento, descartarReporte, editarPregunta, calificarHojas,
}) {
  const [filtroClase, setFiltroClase] = useState(TODAS_LAS_CLASES);
  // Si la clase elegida ya no está asignada (p. ej. tras "Actualizar"), se vuelve a "todas"
  const filtro = [TODAS_LAS_CLASES, SIN_CLASE].includes(filtroClase) || clases.some((c) => String(c.id) === filtroClase)
    ? filtroClase : TODAS_LAS_CLASES;
  const hayIntentosSinClase = todosLosIntentos.some((i) => !i.clase_ids?.length);
  const intentos = useMemo(() => filtrarPorClase(todosLosIntentos, filtro), [todosLosIntentos, filtro]);
  const nombreFiltro = filtro === TODAS_LAS_CLASES ? null
    : filtro === SIN_CLASE ? 'Sin clase' : clases.find((c) => String(c.id) === filtro)?.nombre;

  const estudiantes = useMemo(() => resumenPorEstudiante(intentos), [intentos]);
  const resumen = useMemo(() => resumenGeneral(intentos, estudiantes), [intentos, estudiantes]);
  const porPregunta = useMemo(
    () => estadisticasPorPregunta(examen.preguntas_json || [], intentos),
    [examen, intentos],
  );
  const analisis = useMemo(
    () => analisisDePreguntas(examen.preguntas_json || [], estudiantes),
    [examen, estudiantes],
  );
  const reportesPorPregunta = useMemo(() => {
    const mapa = new Map();
    for (const r of reportes) mapa.set(r.pregunta, [...(mapa.get(r.pregunta) || []), r]);
    return mapa;
  }, [reportes]);
  const porRevisar = (examen.preguntas_json || []).filter((_, i) =>
    analisis[i].pocoDiscriminante || analisis[i].distractoresMuertos.length > 0 || reportesPorPregunta.has(i)).length;

  return (
    <div>
      {/* CABECERA */}
      <div className={`${tarjeta} flex flex-wrap justify-between items-center gap-4 mb-8 p-6`}>
        <div>
          <button onClick={volver} className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-blue-600 bg-transparent border-none cursor-pointer outline-none p-0 mb-2">
            <span className="material-symbols-outlined text-[18px]">arrow_back</span> Historial
          </button>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">
            Resultados: {examen.nombre_examen || 'Examen sin título'}
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            {examen.materia || 'Materia General'} · {(examen.preguntas_json || []).length} preguntas ·{' '}
            {examen.publicado ? 'Publicado' : 'Borrador (los estudiantes no lo ven)'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {calificarHojas && (
            <button onClick={calificarHojas} className="flex items-center gap-2 py-3 px-5 bg-white dark:bg-gray-800 border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl cursor-pointer font-bold text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-400" title="Lee con la cámara las hojas de respuestas impresas">
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">photo_camera</span> Calificar hojas con foto
            </button>
          )}
          <button onClick={recargar} disabled={cargando} className="flex items-center gap-2 py-3 px-5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl cursor-pointer font-bold text-sm outline-none disabled:opacity-50">
            <span className={`material-symbols-outlined text-[19px] ${cargando ? 'animate-spin' : ''}`}>sync</span> Actualizar
          </button>
          <button onClick={() => exportarResultadosCSV(examen, intentos, nombreFiltro)} disabled={!intentos.length} className="flex items-center gap-2 py-3 px-5 bg-blue-600 hover:bg-blue-700 text-white border-none rounded-xl cursor-pointer font-bold text-sm outline-none shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
            <span className="material-symbols-outlined text-[19px]">download</span> Exportar CSV
          </button>
        </div>
      </div>

      {/* RESPUESTAS CORTAS POR CALIFICAR (4.2): la IA no pudo calificarlas */}
      {todosLosIntentos.some((i) => cortasPorRevisar(i) > 0) && (
        <div className={`${tarjeta} p-5 mb-6 border-l-4 border-l-amber-500`} role="status">
          <p className="flex items-start gap-2 text-sm text-gray-800 dark:text-gray-100">
            <span className="material-symbols-outlined text-amber-600 dark:text-amber-400" aria-hidden="true">pending</span>
            <span>
              Hay {todosLosIntentos.reduce((s, i) => s + cortasPorRevisar(i), 0)} respuestas cortas por calificar: la IA no pudo
              calificarlas y por ahora valen 0. Ábrelas con <strong>Revisar</strong> en la tabla de estudiantes y califícalas.
            </span>
          </p>
        </div>
      )}

      {/* FILTRO POR CLASE */}
      {(clases.length > 0 || hayIntentosSinClase) && todosLosIntentos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="text-sm font-bold text-gray-500 dark:text-gray-400 mr-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-[18px]">filter_list</span> Clase:
          </span>
          {[
            { valor: TODAS_LAS_CLASES, nombre: 'Todas' },
            ...clases.map((c) => ({ valor: String(c.id), nombre: c.nombre })),
            ...(hayIntentosSinClase ? [{ valor: SIN_CLASE, nombre: 'Sin clase' }] : []),
          ].map((opcion) => (
            <button
              key={opcion.valor}
              onClick={() => setFiltroClase(opcion.valor)}
              className={`px-4 py-1.5 rounded-full text-sm font-bold border cursor-pointer outline-none transition-colors ${filtro === opcion.valor ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-blue-400'}`}
            >
              {opcion.nombre}
            </button>
          ))}
          {filtro === SIN_CLASE && (
            <span className="text-xs text-gray-500 dark:text-gray-400 w-full mt-1">Estudiantes que ya no pertenecen a ninguna clase con este examen asignado.</span>
          )}
        </div>
      )}

      {cargando && !todosLosIntentos.length ? (
        <div className={`${tarjeta} flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20`}>
          <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando resultados...
        </div>
      ) : error ? (
        <div className={`${tarjeta} p-10 text-center text-red-600 dark:text-red-400 font-bold`}>{error}</div>
      ) : !intentos.length ? (
        <div className={`${tarjeta} flex flex-col items-center text-center p-16`}>
          <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4">hourglass_empty</span>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aún no hay entregas</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md">
            {nombreFiltro
              ? `Nadie de «${nombreFiltro}» ha entregado esta evaluación todavía.`
              : examen.publicado
              ? 'Cuando tus estudiantes entreguen esta evaluación, verás aquí sus calificaciones.'
              : 'Publica esta evaluación desde tu Historial para que tus estudiantes puedan responderla.'}
          </p>
        </div>
      ) : (
        <>
          {/* INDICADORES */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Indicador icono="group" etiqueta="Estudiantes" valor={resumen.totalEstudiantes} detalle={`${resumen.totalIntentos} intentos en total`} />
            <Indicador icono="grade" etiqueta="Promedio" valor={resumen.promedio.toFixed(1)} detalle="Mejor intento de cada estudiante" />
            <Indicador
              icono="verified"
              etiqueta="Aprobados"
              valor={`${Math.round((resumen.aprobados / resumen.totalEstudiantes) * 100)}%`}
              detalle={`${resumen.aprobados} de ${resumen.totalEstudiantes} con ${APROBATORIA} o más`}
            />
            <Indicador icono="timer" etiqueta="Tiempo promedio" valor={formatearTiempo(resumen.tiempoPromedio)} detalle="Por intento" />
          </div>

          {/* POR ESTUDIANTE */}
          <div className={`${tarjeta} p-6 mb-8`}>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-500">person</span> Calificaciones por estudiante
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500 border-b border-gray-100 dark:border-gray-700">
                  <tr>
                    <th className="py-3 pr-4">Estudiante</th>
                    <th className="py-3 pr-4 text-center">Intentos</th>
                    <th className="py-3 pr-4 text-center">Mejor</th>
                    <th className="py-3 pr-4 text-center">Último</th>
                    <th className="py-3 pr-4 text-center" title="Prácticas de lo que fallaron, terminadas (sin calificación)">Prácticas</th>
                    <th className="py-3">Última entrega</th>
                  </tr>
                </thead>
                <tbody>
                  {estudiantes.map((e) => (
                    <tr key={e.estudianteId} className="border-b border-gray-50 dark:border-gray-700/50 align-top">
                      <td className="py-3 pr-4">
                        <div className="font-bold text-gray-900 dark:text-white">{e.nombre}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{e.correo}</div>
                        {e.intentos.length > 1 && (
                          <details className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                            <summary className="cursor-pointer text-blue-600 dark:text-blue-400 font-bold">Ver todos los intentos</summary>
                            <ul className="mt-2 space-y-1">
                              {e.intentos.map((i) => (
                                <li key={i.id}>
                                  {formatearFecha(i.fecha)} — <span className={`font-bold ${colorCalificacion(i.calificacion)}`}>{i.calificacion.toFixed(1)}</span>
                                  {' '}({i.puntos_obtenidos}/{i.puntos_totales} pts, {formatearTiempo(i.tiempo_segundos)})
                                  {i.fuera_de_tiempo && <span className="font-bold text-amber-700 dark:text-amber-400"> · fuera de tiempo</span>}
                                  {i.entrega_automatica && <span className="font-bold text-amber-700 dark:text-amber-400"> · entrega automática</span>}
                                  {i.en_papel && <span className="font-bold text-gray-600 dark:text-gray-300"> · en papel</span>}
                                  {' '}<button onClick={() => revisarIntento(i.id)} className="text-blue-600 dark:text-blue-400 font-bold bg-transparent border-none cursor-pointer outline-none hover:underline p-0">Revisar</button>
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-center text-gray-700 dark:text-gray-300">{e.intentos.length}</td>
                      <td className={`py-3 pr-4 text-center text-lg font-black ${colorCalificacion(e.mejor.calificacion)}`}>{e.mejor.calificacion.toFixed(1)}</td>
                      <td className={`py-3 pr-4 text-center font-bold ${colorCalificacion(e.ultimo.calificacion)}`}>{e.ultimo.calificacion.toFixed(1)}</td>
                      <td className="py-3 pr-4 text-center text-gray-700 dark:text-gray-300">{practicas[String(e.estudianteId)] || 0}</td>
                      <td className="py-3 text-gray-500 dark:text-gray-400">
                        {formatearFecha(e.ultimo.fecha)}
                        {e.intentos.some((i) => cortasPorRevisar(i) > 0) && (
                          <span className="flex items-center gap-1 mt-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">pending</span> Respuestas por calificar
                          </span>
                        )}
                        {e.ultimo.en_papel && (
                          <span className="flex items-center gap-1 mt-1 text-xs font-bold text-gray-600 dark:text-gray-300" title="Hoja de respuestas impresa, calificada con foto">
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">photo_camera</span> En papel
                          </span>
                        )}
                        {e.ultimo.entrega_automatica && (
                          <span className="flex items-center gap-1 mt-1 text-xs font-bold text-amber-700 dark:text-amber-400" title="Se acabó el tiempo sin que el estudiante entregara: se calificaron sus respuestas guardadas">
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">schedule_send</span> Entrega automática
                          </span>
                        )}
                        {e.ultimo.fuera_de_tiempo && (
                          <span className="flex items-center gap-1 mt-1 text-xs font-bold text-amber-700 dark:text-amber-400" title="Se entregó después del tiempo límite o de la fecha límite">
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">schedule</span> Fuera de tiempo
                          </span>
                        )}
                        <button onClick={() => revisarIntento(e.ultimo.id)} className="flex items-center gap-1 mt-1 text-xs text-blue-600 dark:text-blue-400 font-bold bg-transparent border-none cursor-pointer outline-none hover:underline p-0">
                          <span className="material-symbols-outlined text-[16px]">visibility</span> Revisar último
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* POR PREGUNTA */}
          <div className={`${tarjeta} p-6`}>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-500">bar_chart</span> Desempeño por pregunta
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">Porcentaje de acierto sobre todos los intentos. Las preguntas con menos aciertos pueden indicar temas por reforzar. Un error "con seguridad" (el estudiante marcó que estaba seguro) suele indicar un concepto mal aprendido; uno "adivinando", falta de estudio.</p>
            {porRevisar > 0 && (
              <p className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-lg p-3 mb-3">
                <span className="material-symbols-outlined text-[18px]">rule</span>
                <span><strong>{porRevisar === 1 ? '1 pregunta conviene revisarla' : `${porRevisar} preguntas conviene revisarlas`}</strong>: están marcadas abajo como poco discriminantes, con opciones que nadie eligió o reportadas por estudiantes.</span>
              </p>
            )}
            <div className="space-y-5 mt-6">
              {(examen.preguntas_json || []).map((pregunta, indice) => {
                const est = porPregunta[indice];
                const calidad = analisis[indice];
                const reportesPregunta = reportesPorPregunta.get(indice) || [];
                return (
                  <div key={indice} className="border border-gray-100 dark:border-gray-700 rounded-2xl p-5">
                    {(calidad.pocoDiscriminante || calidad.distractoresMuertos.length > 0 || reportesPregunta.length > 0) && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {calidad.pocoDiscriminante && (
                          <Insignia icono="swap_vert" color="rojo" title="Los estudiantes con mejores calificaciones la fallan más que los demás. Suele indicar una pregunta ambigua o con la clave equivocada.">
                            Poco discriminante
                          </Insignia>
                        )}
                        {calidad.distractoresMuertos.map((opcion) => (
                          <Insignia key={opcion} icono="block" color="gris" title="Nadie eligió esta opción: no está funcionando como distractor.">
                            Nadie eligió: {opcion}
                          </Insignia>
                        ))}
                        {reportesPregunta.length > 0 && (
                          <Insignia icono="flag" color="ambar">
                            {reportesPregunta.length === 1 ? 'Reportada 1 vez' : `Reportada ${reportesPregunta.length} veces`}
                          </Insignia>
                        )}
                      </div>
                    )}
                    <div className="flex justify-between gap-4 mb-3">
                      <p className="font-bold text-gray-900 dark:text-white">
                        <span className="text-blue-600 dark:text-blue-400 mr-2">{indice + 1}.</span>{pregunta.pregunta}
                      </p>
                      <span className="text-2xl font-black text-gray-900 dark:text-white whitespace-nowrap">
                        {est.porcentaje == null ? '—' : `${est.porcentaje}%`}
                      </span>
                    </div>
                    <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-3">
                      <div className={`h-full ${colorAcierto(est.porcentaje ?? 0)}`} style={{ width: `${est.porcentaje ?? 0}%` }} />
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                      <div>
                        <span className="inline-flex items-center gap-1 align-middle text-green-600 dark:text-green-400 font-bold"><span className="material-symbols-outlined text-[16px]">check_circle</span> {esCorta(pregunta) ? 'Respuesta modelo:' : 'Correcta:'}</span> {pregunta.respuesta_correcta}
                        <span className="text-gray-400"> · {est.aciertos} de {est.respondidas}</span>
                      </div>
                      {est.distractor && (
                        <div>
                          <span className="inline-flex items-center gap-1 align-middle text-red-600 dark:text-red-400 font-bold"><span className="material-symbols-outlined text-[16px]">cancel</span> Error más común:</span> {est.distractor.opcion}
                          <span className="text-gray-400"> · {est.distractor.veces} {est.distractor.veces === 1 ? 'vez' : 'veces'}</span>
                        </div>
                      )}
                      {est.conSeguridad > 0 && est.respondidas > est.aciertos && (
                        <div>
                          <span className="inline-flex items-center gap-1 align-middle font-bold text-gray-700 dark:text-gray-200"><span className="material-symbols-outlined text-[16px]">psychology_alt</span> Errores:</span>
                          {' '}{est.erroresSeguros} con seguridad · {est.erroresAdivinando} adivinando
                          {est.respondidas - est.aciertos - est.erroresSeguros - est.erroresAdivinando > 0 && (
                            <span className="text-gray-400"> · {est.respondidas - est.aciertos - est.erroresSeguros - est.erroresAdivinando} sin indicar</span>
                          )}
                        </div>
                      )}
                    </div>
                    {hayFalsaSeguridad(est) && (
                      <p className="mt-3 flex items-start gap-2 text-sm font-bold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg p-3">
                        <span className="material-symbols-outlined text-[18px]">priority_high</span>
                        <span>Tu grupo cree dominar esto y no lo domina: {est.erroresSeguros} de {est.respondidas} respuestas fueron incorrectas y marcadas como seguras. Conviene aclarar el concepto en clase.</span>
                      </p>
                    )}
                    {reportesPregunta.length > 0 && (
                      <ListaReportes reportes={reportesPregunta} textoActual={pregunta.pregunta} descartar={descartarReporte} />
                    )}
                    {editarPregunta && (
                      <div className="flex justify-end mt-3">
                        <button
                          type="button"
                          onClick={() => editarPregunta(indice)}
                          title={examen.publicado ? 'Para editarla, primero oculta el examen a los alumnos' : undefined}
                          className="flex items-center gap-1 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline bg-transparent border-none cursor-pointer outline-none p-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span> Editar esta pregunta
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default VistaResultados;
