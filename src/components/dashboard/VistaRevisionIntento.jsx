import React, { useCallback, useEffect, useState } from 'react';
import { APROBATORIA, formatearFecha, formatearTiempo, erroresConSeguridad } from '../../utils/estadisticas';
import { puntosDePregunta } from '../../utils/calificar';
import FuenteDocumento from '../ui/FuenteDocumento';
import { EtiquetaSeguridad } from '../ui/SeguridadRespuesta';
import ReportarPregunta from './ReportarPregunta';
import TutorPregunta from './TutorPregunta';
import NotaPersonal from '../ui/NotaPersonal';
import { guardarNota, notasDelIntento } from '../../api/notas';
import { pedirRevision as apiPedirRevision, resolverRevision, retirarRevision, revisionesDelIntento } from '../../api/revisiones';
import PedirRevision, { ResultadoSolicitud } from './PedirRevision';
import ResolverRevision from './ResolverRevision';
import BotonPracticar from '../ui/BotonPracticar';
import { textoRespuestasOcultas } from '../../utils/configuracion';
import PosicionGrupo from './PosicionGrupo';
import { enOrdenDelIntento, fuePresentada, textoOpcion } from '../../utils/orden';
import { esCorta, fraccionEnIntento } from '../../utils/tipos';
import RespuestaCorta from '../ui/RespuestaCorta';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { EsqueletoPagina } from '../ui/Esqueleto';

const PUNTAJES = [{ valor: 0, texto: '0' }, { valor: 0.5, texto: '½' }, { valor: 1, texto: '1' }];

/** Docente: cambia la calificación de una respuesta corta (la de la IA o la que quedó pendiente). */
function CorregirCorta({ corta, corregir }) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const elegir = async (puntaje) => {
    setGuardando(true);
    setError(null);
    try {
      await corregir(puntaje);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-bold text-gray-600 dark:text-gray-300">
        {corta?.estado === 'pendiente' ? 'Califícala:' : 'Cambiar calificación:'}
      </span>
      {PUNTAJES.map((p) => {
        const actual = corta && corta.estado !== 'pendiente' && Number(corta.puntaje) === p.valor;
        return (
          <button key={p.valor} type="button" disabled={guardando} aria-pressed={actual} onClick={() => elegir(p.valor)}
            className={`w-10 h-9 rounded-lg border-2 font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400 disabled:opacity-50 ${actual ? 'border-marca-600 bg-marca-600 text-white' : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200'}`}>
            {p.texto}
          </button>
        );
      })}
      {error && <span className="text-red-600 dark:text-red-400 font-bold" role="alert">{error}</span>}
    </div>
  );
}

/** 6.7: las notas del estudiante en las preguntas del intento ({ "<índice>": { texto, fecha } }) y cómo guardarlas. */
function useNotasDelIntento(intentoId, activo) {
  const [estado, setEstado] = useState({ id: null, notas: {} });
  useEffect(() => {
    if (!activo || intentoId == null) return undefined;
    let vigente = true;
    notasDelIntento(intentoId)
      .then(({ notas }) => { if (vigente) setEstado({ id: intentoId, notas }); })
      .catch(() => { /* sin las notas la revisión sigue funcionando */ });
    return () => { vigente = false; };
  }, [intentoId, activo]);

  const guardar = async (indice, texto) => {
    const { nota } = await guardarNota(intentoId, indice, texto);
    setEstado((previo) => {
      const notas = { ...(previo.id === intentoId ? previo.notas : {}) };
      if (nota) notas[String(indice)] = nota;
      else delete notas[String(indice)];
      return { id: intentoId, notas };
    });
  };
  return { notas: estado.id === intentoId ? estado.notas : {}, cargadas: estado.id === intentoId, guardar };
}

/** 6.8: las solicitudes de revisión del intento ({ "<índice>": solicitud }) y lo que se puede hacer con ellas. */
function useRevisionesDelIntento(intentoId, activo) {
  const [estado, setEstado] = useState({ id: null, datos: null });
  const cargar = useCallback(() => revisionesDelIntento(intentoId)
    .then((datos) => setEstado({ id: intentoId, datos }))
    .catch(() => { /* sin las solicitudes la revisión sigue funcionando */ }), [intentoId]);
  useEffect(() => {
    if (activo && intentoId != null) cargar();
  }, [intentoId, activo, cargar]);
  const datos = estado.id === intentoId ? estado.datos : null;
  return {
    datos,
    pedir: async (indice, argumento) => { await apiPedirRevision(intentoId, indice, argumento); await cargar(); },
    retirar: async (indice) => { await retirarRevision(intentoId, indice); await cargar(); },
    resolver: async (solicitudId, decision) => { await resolverRevision(solicitudId, decision); await cargar(); },
  };
}

/**
 * Revisión de solo lectura de un intento entregado: respuestas elegidas, clave y retroalimentación.
 * `reportar(intentoId, { pregunta, motivo, comentario })`: solo el estudiante (muestra "Reportar pregunta").
 * `practicar`: solo el estudiante; muestra "Practicar lo que fallé" si falló alguna pregunta.
 * `tutor`: solo el estudiante; "¿Por qué?" en cada pregunta (6.1), si el docente muestra las respuestas.
 * `corregirCorta(indice, puntaje)`: solo el docente; califica o corrige una respuesta corta (4.2).
 * `verTemas(examenId)`: solo el estudiante; enlace al mapa de temas débiles del examen (6.4).
 * `notas`: solo el estudiante; nota personal en cada pregunta (6.7).
 * `revisiones`: 'pedir' (el estudiante pide revisar la calificación de una pregunta) o 'resolver' (el docente
 *   acepta o rechaza las solicitudes del intento) (6.8). `alCambiarCalificacion()`: después de resolver una.
 */
function VistaRevisionIntento({ revision, error, volver, textoVolver, reportar, practicar = false, tutor = false, corregirCorta, verTemas, notas: conNotas = false, revisiones: modoRevisiones = null, alCambiarCalificacion }) {
  const notas = useNotasDelIntento(revision?.intento?.id, conNotas);
  const solicitudes = useRevisionesDelIntento(revision?.intento?.id, !!modoRevisiones && revision?.respuestas_visibles !== false);
  if (error) {
    return (
      <Tarjeta relleno="ninguno" className="p-10 text-center">
        <p className="text-red-600 dark:text-red-400 font-bold mb-6">{error}</p>
        <Boton variante="secundario" onClick={volver}>{textoVolver}</Boton>
      </Tarjeta>
    );
  }
  if (!revision) {
    return (
      <EsqueletoPagina texto="Cargando revisión..." bloques={3} className="max-w-4xl mx-auto" />
    );
  }

  const { intento, examen } = revision;
  const preguntas = examen.preguntas_json;
  // 5.7: en un examen impreso con solo algunas preguntas, las demás no cuentan
  const presentadas = preguntas.map((_, i) => i).filter((i) => fuePresentada(intento, i));
  const aciertos = presentadas.filter((i) => fraccionEnIntento(preguntas[i], intento, i) >= 1).length;
  const aprobado = intento.calificacion >= APROBATORIA;
  const indicoSeguridad = Object.keys(intento.seguridad || {}).length > 0;
  const erroresSeguros = erroresConSeguridad(preguntas, intento);
  // El docente puede no mostrar (todavía) las respuestas (4.1): entonces solo se ve la calificación y lo elegido
  const visibles = revision.respuestas_visibles !== false;

  return (
    <div className="max-w-4xl mx-auto">
      {/* RESUMEN */}
      <Tarjeta className="mb-6">
        <button onClick={volver} className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-marca-600 bg-transparent border-none cursor-pointer outline-none p-0 mb-3">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span> {textoVolver}
        </button>
        <div className="flex flex-wrap justify-between items-start gap-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">{examen.nombre_examen}</h2>
            <p className="text-gray-500 dark:text-gray-400">{examen.materia || 'Materia General'} · Entregado el {formatearFecha(intento.fecha)}</p>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <div className={`text-5xl font-black ${aprobado ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{intento.calificacion.toFixed(1)}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Calificación</div>
            </div>
            {visibles && (
              <div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{aciertos}/{presentadas.length}</div>
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Aciertos</div>
              </div>
            )}
            <div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{formatearTiempo(intento.tiempo_segundos)}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Tiempo</div>
            </div>
            {indicoSeguridad && visibles && (
              <div title="Respuestas incorrectas que marcaste como seguras">
                <div className={`text-2xl font-bold mt-2 ${erroresSeguros ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>{erroresSeguros}</div>
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-1">Errores con seguridad</div>
              </div>
            )}
          </div>
        </div>
        {intento.en_papel && (
          <p className="mt-4 flex items-start gap-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 rounded-xl p-3">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">photo_camera</span>
            Respondido en papel: el docente calificó la hoja de respuestas con una foto.
          </p>
        )}
        {intento.entrega_automatica && (
          <p className="mt-4 flex items-start gap-2 text-sm font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">schedule_send</span>
            Entrega automática: se acabó el tiempo antes de entregar y se calificaron las respuestas que quedaron guardadas.
          </p>
        )}
        {intento.fuera_de_tiempo && (
          <p className="mt-4 flex items-start gap-2 text-sm font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">schedule</span>
            Entregado fuera de tiempo (después del tiempo o de la fecha límite).
          </p>
        )}
        {!visibles && (
          <p className="mt-4 flex items-start gap-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 rounded-xl p-3">
            <span className="material-symbols-outlined text-[18px] text-marca-600 dark:text-marca-400" aria-hidden="true">visibility_off</span>
            {textoRespuestasOcultas(examen.configuracion)}
          </p>
        )}
        {/* 6.13: solo llega al estudiante, si el docente la activó */}
        <PosicionGrupo posicion={revision.posicion} />
        {practicar && visibles && aciertos < presentadas.length && (
          <BotonPracticar intentoId={intento.id} className="mt-5 pt-5 border-t border-gray-100 dark:border-gray-700" />
        )}
        {verTemas && visibles && (
          <Boton variante="texto" tamano="sm" icono="insights" className="mt-3 -ml-3" onClick={() => verTemas(examen.id)}>
            Ver mis temas débiles en este examen
          </Boton>
        )}
      </Tarjeta>

      {/* PREGUNTAS */}
      <div className="space-y-5 pb-16">
        {/* En el orden en que lo vio el estudiante (2.6); `indice` es el original (respuestas, reportes) */}
        {enOrdenDelIntento(preguntas, intento.orden).map(({ pregunta, indice, opciones, barajadas }, posicion) => {
          const elegida = intento.respuestas[String(indice)];
          const corta = intento.respuestas_cortas?.[String(indice)];
          const fraccion = fraccionEnIntento(pregunta, intento, indice); // 6.8: con las revisiones aceptadas
          const solicitud = solicitudes.datos?.solicitudes?.[String(indice)];
          const acerto = fraccion >= 1;
          const parcial = fraccion > 0 && fraccion < 1;
          return (
            <Tarjeta key={indice} className={`border-l-4 ${!visibles ? 'border-l-gray-300 dark:border-l-gray-600' : acerto ? 'border-l-green-500' : parcial ? 'border-l-amber-500' : 'border-l-red-500'}`}>
              <div className="flex justify-between gap-4 mb-4">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  <span className="text-marca-600 dark:text-marca-400 mr-2">{posicion + 1}.</span>{pregunta.pregunta}
                  {posicion !== indice && (
                    <span className="block text-xs font-medium text-gray-400 dark:text-gray-500 mt-1">Pregunta {indice + 1} del examen original</span>
                  )}
                  {pregunta.version_equivalente && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 text-xs font-bold"
                      title="Le tocó la versión equivalente de esta pregunta: mide lo mismo y se califica igual">
                      Versión equivalente
                    </span>
                  )}
                </h3>
                {visibles ? (
                  <span className={`flex items-center gap-1 text-sm font-bold whitespace-nowrap ${acerto ? 'text-green-600 dark:text-green-400' : parcial ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                    <span className="material-symbols-outlined text-[18px]">{acerto ? 'check_circle' : parcial ? 'contrast' : 'cancel'}</span>
                    {fraccion > 0 ? `+${Math.round(puntosDePregunta(pregunta) * fraccion * 100) / 100}` : '0'} / {puntosDePregunta(pregunta)} pts
                  </span>
                ) : (
                  <span className="text-sm font-bold whitespace-nowrap text-gray-500 dark:text-gray-400">{puntosDePregunta(pregunta)} pts</span>
                )}
              </div>

              {esCorta(pregunta) ? (
                <>
                  <RespuestaCorta pregunta={pregunta} modo={visibles ? 'corregida' : 'sin_correccion'} valor={elegida ?? corta?.texto ?? ''} corta={corta} />
                  {corregirCorta && <CorregirCorta corta={corta} corregir={(puntaje) => corregirCorta(indice, puntaje)} />}
                </>
              ) : (
              <ul className="space-y-2">
                {opciones.map(({ texto: opcion, posicion: i }) => {
                  const esCorrecta = opcion === pregunta.respuesta_correcta;
                  const esElegida = opcion === elegida;
                  const estilo = !visibles
                    ? (esElegida ? 'border-marca-500 bg-marca-50 dark:bg-marca-900/20 text-marca-800 dark:text-marca-300 font-bold' : 'border-gray-100 dark:border-gray-700 text-gray-500 dark:text-gray-400')
                    : esCorrecta
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-bold'
                    : esElegida
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300'
                      : 'border-gray-100 dark:border-gray-700 text-gray-500 dark:text-gray-400';
                  return (
                    <li key={i} className={`flex items-center gap-3 p-3 rounded-xl border-2 ${estilo}`}>
                      <span className="material-symbols-outlined text-[20px]">
                        {!visibles ? (esElegida ? 'radio_button_checked' : 'radio_button_unchecked')
                          : esCorrecta ? 'check_circle' : esElegida ? 'cancel' : 'radio_button_unchecked'}
                      </span>
                      <span className="flex-1">{textoOpcion(pregunta, opcion, barajadas)}</span>
                      {esElegida && <span className="text-xs font-bold uppercase tracking-wider">Tu respuesta</span>}
                    </li>
                  );
                })}
              </ul>
              )}
              {!esCorta(pregunta) && elegida === undefined && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">No respondiste esta pregunta.</p>
              )}
              <div className="mt-3 empty:hidden">
                {visibles && <EtiquetaSeguridad valor={intento.seguridad?.[String(indice)]} acerto={acerto} />}
              </div>

              {pregunta.justificacion_pedagogica && (
                <div className="mt-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-100 dark:border-yellow-800/50">
                  <h4 className="flex items-center gap-2 font-bold text-yellow-800 dark:text-yellow-300 mb-1 text-sm">
                    <span className="material-symbols-outlined text-[18px]">lightbulb</span> Retroalimentación
                  </h4>
                  <p className="text-sm text-yellow-900 dark:text-yellow-200 leading-relaxed">{pregunta.justificacion_pedagogica}</p>
                </div>
              )}
              {visibles && <FuenteDocumento fuente={pregunta.fuente} fallo={!acerto} className="mt-3" />}
              {tutor && visibles && (
                <div className="mt-3">
                  <TutorPregunta intentoId={intento.id} indice={indice} corta={esCorta(pregunta)} acerto={acerto} />
                </div>
              )}
              {modoRevisiones === 'pedir' && visibles && solicitudes.datos && (
                <div className="mt-3">
                  <PedirRevision
                    solicitud={solicitud}
                    puede={fraccion < 1 && fuePresentada(intento, indice) && !(esCorta(pregunta) && corta?.estado === 'pendiente')}
                    restantes={solicitudes.datos.restantes}
                    minimo={solicitudes.datos.min_caracteres}
                    maximo={solicitudes.datos.max_caracteres}
                    puntos={puntosDePregunta(pregunta)}
                    enviar={(argumento) => solicitudes.pedir(indice, argumento)}
                    retirar={() => solicitudes.retirar(indice)}
                  />
                </div>
              )}
              {modoRevisiones === 'resolver' && solicitud && (
                <div className="mt-3">
                  {solicitud.estado === 'pendiente' ? (
                    <ResolverRevision solicitud={solicitud} puntos={puntosDePregunta(pregunta)} puntajeActual={fraccion}
                      resolver={async (decision) => { await solicitudes.resolver(solicitud.id, decision); alCambiarCalificacion?.(); }} />
                  ) : (
                    <ResultadoSolicitud solicitud={solicitud} puntos={puntosDePregunta(pregunta)} paraDocente />
                  )}
                </div>
              )}
              {conNotas && notas.cargadas && (
                <div className="mt-3">
                  <NotaPersonal nota={notas.notas[String(indice)]} guardar={(texto) => notas.guardar(indice, texto)} />
                </div>
              )}
              {reportar && (
                <div className="mt-3">
                  <ReportarPregunta
                    yaReportada={revision.preguntas_reportadas?.includes(indice)}
                    enviar={(datos) => reportar(intento.id, { pregunta: indice, ...datos })}
                  />
                </div>
              )}
            </Tarjeta>
          );
        })}
      </div>
    </div>
  );
}

export default VistaRevisionIntento;
