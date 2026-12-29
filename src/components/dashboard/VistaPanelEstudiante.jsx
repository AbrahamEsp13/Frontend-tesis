import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { resumenConfiguracion, textoMotivo } from '../../utils/configuracion';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import Campo from '../ui/Campo';
import Insignia from '../ui/Insignia';
import { EsqueletoLista } from '../ui/Esqueleto';
import { useResumenRepaso } from '../../hooks/useRepaso';
import { POR_HACER, esUrgente, evaluacionesDelCalendario, textoRestante } from '../../utils/calendario';
import { codigoDesdeTexto } from '../../utils/unirse';

/** 6.6: evaluaciones por hacer que cierran en menos de 24 horas, con enlace al calendario. */
function AvisoCierres({ lista, misResultados, irACalendario }) {
  const ahora = new Date();
  const urgentes = evaluacionesDelCalendario(lista, misResultados)
    .filter((e) => POR_HACER.includes(e.estado) && e.cierre && esUrgente(e.cierre, ahora));
  if (!urgentes.length) return null;
  return (
    <Tarjeta className="mb-8 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-red-500">
      <div className="flex items-start gap-3 min-w-0">
        <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[28px]" aria-hidden="true">alarm</span>
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {urgentes.length === 1 ? `${urgentes[0].nombre} cierra ${textoRestante(urgentes[0].cierre, ahora)}` : `${urgentes.length} evaluaciones cierran en menos de un día`}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {urgentes.length === 1 ? 'Todavía no la entregas.' : urgentes.map((e) => e.nombre).join(', ')}
          </p>
        </div>
      </div>
      <Boton variante="secundario" icono="calendar_month" onClick={irACalendario}>Ver calendario</Boton>
    </Tarjeta>
  );
}

/** 6.2: si hoy le tocan tarjetas de repaso, un aviso con el botón para empezar. */
function AvisoRepaso({ irARepaso }) {
  const resumen = useResumenRepaso();
  if (!resumen?.pendientes) return null;
  const n = resumen.pendientes;
  return (
    <Tarjeta className="mb-8 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-marca-500">
      <div className="flex items-start gap-3 min-w-0">
        <span className="material-symbols-outlined text-marca-500 text-[28px]" aria-hidden="true">style</span>
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {n === 1 ? 'Tienes 1 pregunta para repasar hoy' : `Tienes ${n} preguntas para repasar hoy`}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Preguntas que fallaste en tus evaluaciones; toma unos minutos y no cuenta para tu calificación.</p>
        </div>
      </div>
      <Boton icono="style" onClick={irARepaso}>Repasar ahora</Boton>
    </Tarjeta>
  );
}

function UnirseAClase({ unirse }) {
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    setEnviando(true);
    if (await unirse(codigo.trim())) setCodigo('');
    setEnviando(false);
  };

  return (
    <form onSubmit={enviar} className="flex gap-3">
      <Campo
        value={codigo}
        // 6.9: si pega el enlace del QR, se queda solo con el código
        onChange={(e) => setCodigo(codigoDesdeTexto(e.target.value).toUpperCase().slice(0, 20))}
        placeholder="Código de la clase"
        aria-label="Código de la clase"
        className="flex-1 min-w-0 font-mono tracking-widest"
      />
      <Boton type="submit" disabled={!codigo.trim()} cargando={enviando} textoCargando="Uniendo...">
        Unirme
      </Boton>
    </form>
  );
}

function VistaPanelEstudiante({ listaHistorial, cargandoHistorial, intentarIniciarExamen, clases, cargandoClases, unirse, salir, misResultados = [], verMisResultados, irARepaso, irAGuia, irACalendario }) {
  const [confirmarSalida, setConfirmarSalida] = useState(null);
  const resultadoDe = (examenId) => misResultados.find((g) => g.cuestionarioId === examenId);

  // Desde una notificación (4.8): se lleva la vista a esa evaluación y se resalta
  const resaltada = useLocation().state?.examen ?? null;
  const hayResaltada = !cargandoHistorial && listaHistorial.some((r) => r.id === resaltada);
  useEffect(() => {
    if (hayResaltada) document.getElementById(`evaluacion-${resaltada}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [hayResaltada, resaltada]);

  return (
    <div>
      <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">Evaluaciones Disponibles</h2>
      <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-xl">A continuación encontrarás las evaluaciones que tus docentes publicaron en tus clases. Selecciona una para comenzar. ¡Mucho éxito!</p>

      {irACalendario && !cargandoHistorial && <AvisoCierres lista={listaHistorial} misResultados={misResultados} irACalendario={irACalendario} />}
      {irARepaso && <AvisoRepaso irARepaso={irARepaso} />}

      {/* MIS CLASES */}
      <Tarjeta className="mb-8">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-marca-500">school</span> Mis clases
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Pide a tu docente el código de su clase para ver sus evaluaciones, o escanea con la cámara del celular el QR que te muestre.</p>
        <UnirseAClase unirse={unirse} />

        {!cargandoClases && clases.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {clases.map((c) => (
              <span key={c.id} className="flex items-center gap-2 bg-marca-50 dark:bg-marca-900/20 text-marca-800 dark:text-marca-300 border border-marca-100 dark:border-marca-800 rounded-full pl-4 pr-2 py-1.5 text-sm font-bold">
                {c.nombre} <span className="font-normal text-marca-600/70 dark:text-marca-400/70">· {c.docente}</span>
                {confirmarSalida === c.id ? (
                  <>
                    <button onClick={() => { setConfirmarSalida(null); salir(c.id); }} className="text-xs bg-red-600 text-white rounded-full px-2 py-0.5 border-none cursor-pointer">Salir</button>
                    <button onClick={() => setConfirmarSalida(null)} className="text-xs bg-transparent text-gray-500 border-none cursor-pointer">No</button>
                  </>
                ) : (
                  <button onClick={() => setConfirmarSalida(c.id)} className="flex text-marca-400 hover:text-red-600 bg-transparent border-none cursor-pointer outline-none" title="Salir de la clase">
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
      </Tarjeta>

      {cargandoHistorial ? (
        <EsqueletoLista texto="Buscando evaluaciones..." />
      ) : listaHistorial.length === 0 ? (
        <Tarjeta relleno="ninguno" className="p-10 text-center">
          <span className="material-symbols-outlined text-5xl text-gray-300 mb-4 block animate-pulse">inbox</span>
          <p className="text-gray-500 dark:text-gray-400 font-medium m-0 max-w-sm mx-auto">
            {clases.length
              ? 'Tus docentes aún no han publicado evaluaciones en tus clases. Vuelve a intentarlo más tarde.'
              : 'Todavía no perteneces a ninguna clase. Únete con el código que te dé tu docente.'}
          </p>
        </Tarjeta>
      ) : (
        listaHistorial.map((registro) => (
          <div key={registro.id} id={`evaluacion-${registro.id}`} className={`bg-white dark:bg-gray-800 border p-8 rounded-2xl mb-5 shadow-lg shadow-marca-500/5 transition-transform hover:-translate-y-1 ${registro.id === resaltada ? 'border-marca-500 ring-2 ring-marca-400 dark:border-marca-400' : 'border-marca-100 dark:border-gray-700'}`}>
            <div className="flex justify-between items-center mb-2 gap-4">
              <h3 className="m-0 text-2xl font-bold text-marca-800 dark:text-marca-300 flex items-center gap-3 leading-tight">
                <span className="material-symbols-outlined text-3xl">assignment</span>
                Evaluación: {registro.nombre_examen || registro.nombre_documento}
              </h3>
              <Insignia color="azul">
                {registro.preguntas_json.length} Preguntas
              </Insignia>
            </div>
            {registro.clases?.length > 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px]">school</span> {registro.clases.join(', ')}
              </p>
            )}
            {/* Condiciones del docente (4.1): cierre, tiempo, intentos, respuestas */}
            {resumenConfiguracion(registro.configuracion, registro.mi_estado, registro.mis_ajustes).length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {resumenConfiguracion(registro.configuracion, registro.mi_estado, registro.mis_ajustes).map((chip) => (
                  <span key={chip.texto} className="flex items-center gap-1.5 text-sm bg-gray-50 dark:bg-gray-900/40 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1">
                    <span className="material-symbols-outlined text-[18px] text-marca-600 dark:text-marca-400" aria-hidden="true">{chip.icono}</span> {chip.texto}
                  </span>
                ))}
              </div>
            )}
            {/* 6.3: guía de estudio, si el docente la activó */}
            {registro.configuracion?.guia_estudio && irAGuia && (
              <div className="mb-4">
                <Boton variante="secundario" tamano="sm" icono="menu_book" onClick={() => irAGuia(registro.id)}>
                  Guía de estudio
                </Boton>
              </div>
            )}
            {resultadoDe(registro.id) && (
              <div className="flex flex-wrap items-center gap-3 mb-5 text-sm bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 rounded-xl px-4 py-2.5">
                <span className="material-symbols-outlined text-[18px] text-gray-400">grading</span>
                <span className="text-gray-600 dark:text-gray-300">
                  Tu mejor calificación: <strong className={resultadoDe(registro.id).mejor.calificacion >= 6 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>{resultadoDe(registro.id).mejor.calificacion.toFixed(1)}</strong>
                  {' '}· {resultadoDe(registro.id).intentos.length} {resultadoDe(registro.id).intentos.length === 1 ? 'intento' : 'intentos'}
                </span>
                <Boton variante="texto" tamano="sm" onClick={verMisResultados} className="ml-auto">
                  Ver resultados
                </Boton>
              </div>
            )}
            {registro.mi_estado && !registro.mi_estado.puede_iniciar ? (
              <p className="w-full py-4 bg-gray-100 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 rounded-xl font-bold text-lg flex justify-center items-center gap-2 m-0">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">{registro.mi_estado.motivo === 'cerrado' ? 'event_busy' : 'block'}</span>
                {textoMotivo(registro.mi_estado.motivo)}
              </p>
            ) : (
              <Boton
                variante="exito"
                tamano="xl"
                anchoCompleto
                icono={registro.mi_estado?.en_curso ? 'resume' : 'play_circle'}
                onClick={() => intentarIniciarExamen(registro)}
              >
                {registro.mi_estado?.en_curso ? 'Retomar Evaluación' : 'Iniciar Evaluación'}
              </Boton>
            )}
          </div>
        ))
      )}
    </div>
  );
}

export default VistaPanelEstudiante;
