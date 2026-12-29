import React from 'react';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import GraficaPromedios from './GraficaPromedios';
import { EsqueletoPagina } from '../ui/Esqueleto';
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

const textoEntregaron = (ex) => (ex.esperados
  ? `Entregaron ${ex.entregaron} de ${ex.esperados} estudiantes de sus clases`
  : `${ex.entregas} ${ex.entregas === 1 ? 'entrega' : 'entregas'}`);

/** Por qué un estudiante está en riesgo, en palabras. */
function motivosRiesgo(r) {
  const motivos = [];
  if (r.reprobados) motivos.push(`${r.reprobados} de ${r.calificados} ${r.calificados === 1 ? 'examen reprobado' : 'exámenes reprobados'}`);
  if (r.sin_entregar) motivos.push(`${r.sin_entregar} ${r.sin_entregar === 1 ? 'vencido sin entregar' : 'vencidos sin entregar'}`);
  return motivos.join(', ');
}

const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
/** "mañana", "en 3 días", "en 5 horas" (la fecha llega en UTC sin zona). */
function cuandoCierra(fecha) {
  const fin = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(fecha) ? fecha : `${fecha}Z`);
  const horas = (fin - Date.now()) / 3600000;
  return horas < 24 ? relativo.format(Math.max(1, Math.round(horas)), 'hour') : relativo.format(Math.round(horas / 24), 'day');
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
 * clases sin estudiantes), gráficas del promedio por examen y por clase (5.10), estudiantes en
 * riesgo, próximos vencimientos y las últimas entregas.
 */
function VistaInicioDocente({ nombre, creditos, resumen, error, ir, verResultados, revisarIntento, abrirBorrador, publicar }) {
  if (!resumen) {
    return error ? (
      <Tarjeta relleno="ninguno" className="p-10 text-center text-red-600 dark:text-red-400 font-bold">{error}</Tarjeta>
    ) : (
      <EsqueletoPagina texto="Cargando tu inicio..." />
    );
  }

  const { entregas_recientes: entregas, borradores, publicados_sin_clase: sinClase, clases, reportes, revisiones = [] } = resumen;
  // 5.10 (un servidor anterior puede no mandarlos)
  const examenes = resumen.examenes ?? [];
  const enRiesgo = resumen.en_riesgo ?? [];
  const totalEnRiesgo = resumen.total_en_riesgo ?? enRiesgo.length;
  const vencimientos = resumen.proximos_vencimientos ?? [];
  const clasesVacias = clases.filter((c) => c.num_estudiantes === 0);
  const hayPendientes = sinClase.length || reportes.length || revisiones.length || borradores.length || clasesVacias.length;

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
                {revisiones.map((r) => (
                  <Pendiente key={`rv-${r.cuestionario_id}`} icono="rate_review" color="ambar"
                    accion={<Boton variante="texto" tamano="sm" onClick={() => verResultados(r.cuestionario_id, 'revisiones')}>Responder</Boton>}>
                    {r.pendientes === 1 ? '1 solicitud de revisión de calificación' : `${r.pendientes} solicitudes de revisión de calificación`} en <strong>{r.nombre_examen}</strong>.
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

          {/* GRÁFICAS (5.10) */}
          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            <Tarjeta como="section" className="min-w-0" aria-labelledby="titulo-por-examen">
              <h3 id="titulo-por-examen" className="text-xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                <span className="material-symbols-outlined text-marca-500" aria-hidden="true">bar_chart</span> Promedio por examen
              </h3>
              {examenes.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Cuando tus estudiantes entreguen, aquí verás el promedio de cada examen publicado.</p>
              ) : (
                <GraficaPromedios
                  descripcion="Exámenes publicados más recientes, con el mejor intento de cada estudiante."
                  filas={examenes.map((ex) => ({
                    clave: ex.id,
                    etiqueta: ex.nombre_examen,
                    valor: ex.promedio,
                    detalle: textoEntregaron(ex),
                    extras: [{ titulo: 'Entregaron', valor: ex.esperados ? `${ex.entregaron} de ${ex.esperados}` : ex.entregas }],
                    alElegir: () => verResultados(ex.id),
                  }))}
                />
              )}
            </Tarjeta>

            <Tarjeta como="section" className="min-w-0" aria-labelledby="titulo-clases">
              <div className="flex justify-between items-center mb-1">
                <h3 id="titulo-clases" className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-marca-500" aria-hidden="true">school</span> Promedio por clase
                </h3>
                <Boton variante="texto" tamano="sm" onClick={() => ir('clases')}>Administrar</Boton>
              </div>
              {clases.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Aún no tienes clases. <button onClick={() => ir('clases')} className="font-bold text-marca-600 dark:text-marca-400 hover:underline bg-transparent border-none cursor-pointer outline-none p-0 focus-visible:underline">Crea una</button> para que tus estudiantes vean tus exámenes.
                </p>
              ) : (
                <GraficaPromedios
                  descripcion="Mejor intento de cada estudiante en cada examen asignado a la clase."
                  filas={clases.map((c) => ({
                    clave: c.id,
                    etiqueta: c.nombre,
                    valor: c.promedio,
                    detalle: `${c.num_estudiantes} ${c.num_estudiantes === 1 ? 'estudiante' : 'estudiantes'} · ${c.num_cuestionarios} ${c.num_cuestionarios === 1 ? 'examen' : 'exámenes'}`,
                    extras: [{ titulo: 'Estudiantes', valor: c.num_estudiantes }, { titulo: 'Exámenes', valor: c.num_cuestionarios }],
                    alElegir: () => ir('clases'),
                  }))}
                />
              )}
            </Tarjeta>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            {/* ESTUDIANTES EN RIESGO */}
            <Tarjeta como="section" className="min-w-0" aria-labelledby="titulo-riesgo">
              <h3 id="titulo-riesgo" className="text-xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                <span className="material-symbols-outlined text-red-500" aria-hidden="true">person_alert</span> Estudiantes en riesgo
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Promedio menor a {APROBATORIA} o dos o más exámenes vencidos sin entregar.
              </p>
              {enRiesgo.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {clases.some((c) => c.num_estudiantes > 0) ? 'Nadie por ahora: tus estudiantes aprueban y están al día.' : 'Cuando tengas estudiantes en tus clases, aquí verás a quién apoyar.'}
                </p>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {enRiesgo.map((r) => (
                    <li key={r.estudiante_id} className="flex items-center gap-3 py-2.5">
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold text-gray-900 dark:text-white truncate">{r.nombre}</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">
                          {[r.clases.join(', '), motivosRiesgo(r)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span className={`text-xl font-black tabular-nums ${r.promedio == null ? 'text-gray-400' : colorNota(r.promedio)}`} title="Promedio de sus mejores intentos">
                        {r.promedio == null ? '—' : r.promedio.toFixed(1)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {totalEnRiesgo > enRiesgo.length && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Y {totalEnRiesgo - enRiesgo.length} más. Revisa los resultados de cada examen para verlos todos.</p>
              )}
            </Tarjeta>

            {/* PRÓXIMOS VENCIMIENTOS */}
            <Tarjeta como="section" className="min-w-0" aria-labelledby="titulo-vencimientos">
              <h3 id="titulo-vencimientos" className="text-xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-500" aria-hidden="true">event</span> Próximos vencimientos
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Exámenes publicados que cierran en los próximos 14 días.</p>
              {vencimientos.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Ningún examen cierra pronto. La fecha límite se pone en Configurar.</p>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {vencimientos.map((v) => (
                    <li key={v.id}>
                      <button onClick={() => verResultados(v.id)} className="w-full flex items-center gap-3 py-2.5 text-left bg-transparent border-none cursor-pointer outline-none rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/40 focus-visible:ring-2 focus-visible:ring-marca-400 px-2 -mx-2">
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold text-gray-900 dark:text-white truncate">{v.nombre_examen}</span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">
                            Cierra {cuandoCierra(v.fecha_limite)} · {formatearFecha(v.fecha_limite)}
                          </span>
                        </span>
                        {v.esperados > 0 && (
                          <span className="shrink-0 w-28 text-right">
                            <span className="block text-xs font-bold text-gray-700 dark:text-gray-200 tabular-nums">{v.entregaron} de {v.esperados}</span>
                            <span className="mt-1 block h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden" aria-hidden="true">
                              <span className="block h-full rounded-full bg-marca-500" style={{ width: `${(v.entregaron / v.esperados) * 100}%` }} />
                            </span>
                            <span className="sr-only"> entregaron</span>
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Tarjeta>
          </div>

          {/* ENTREGAS RECIENTES */}
          <Tarjeta como="section" aria-labelledby="titulo-entregas">
            <h3 id="titulo-entregas" className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-marca-500" aria-hidden="true">inbox</span> Entregas recientes
            </h3>
            {entregas.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Todavía no hay entregas en tus exámenes.</p>
            ) : (
              <ul className="grid lg:grid-cols-2 lg:gap-x-8">
                {entregas.map((e) => (
                  <li key={e.intento_id} className="border-t border-gray-100 dark:border-gray-700 first:border-t-0 lg:[&:nth-child(2)]:border-t-0">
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
        </>
      )}
    </div>
  );
}

export default VistaInicioDocente;
