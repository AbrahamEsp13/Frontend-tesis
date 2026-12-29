import React, { useEffect, useState } from 'react';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { EsqueletoLista } from '../ui/Esqueleto';
import {
  POR_HACER, diasDeSemana, esUrgente, evaluacionesDelCalendario, formatearDiaCorto, formatearHora, formatearSemana,
  inicioDeSemana, mismoDia, textoRestante,
} from '../../utils/calendario';

const ESTADOS = {
  en_curso: { texto: 'En curso', icono: 'resume', clases: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  pendiente: { texto: 'Por hacer', icono: 'pending_actions', clases: 'bg-marca-50 text-marca-700 dark:bg-marca-900/30 dark:text-marca-300' },
  mejorable: { texto: 'Entregada, puedes mejorarla', icono: 'task_alt', clases: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  entregada: { texto: 'Entregada', icono: 'task_alt', clases: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  perdida: { texto: 'No entregada', icono: 'event_busy', clases: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' },
};

/** La hora actual, actualizada cada minuto (para el tiempo restante). */
function useAhora() {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  return ahora;
}

function ChipEstado({ estado }) {
  const e = ESTADOS[estado];
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${e.clases}`}>
      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{e.icono}</span>{e.texto}
    </span>
  );
}

const textoIntentos = (ev) => (ev.maximos == null
  ? 'Intentos ilimitados'
  : ev.restantes === 1 ? 'Te queda 1 intento' : `Te quedan ${ev.restantes} intentos`);

/** Detalle de una evaluación: cierre, tiempo restante, intentos y tiempo para responder. */
function Detalle({ ev, ahora, conFecha = false }) {
  const urgente = ev.cierre && POR_HACER.includes(ev.estado) && esUrgente(ev.cierre, ahora);
  return (
    <ul className="m-0 p-0 list-none space-y-0.5 text-xs text-gray-600 dark:text-gray-300">
      {ev.cierre && (
        <li className={`flex items-center gap-1 ${urgente ? 'font-bold text-red-700 dark:text-red-300' : ''}`}>
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{urgente ? 'alarm' : 'event'}</span>
          {conFecha ? `${formatearDiaCorto(ev.cierre)}, ${formatearHora(ev.cierre)}` : `Cierra ${formatearHora(ev.cierre)}`}
          {' · '}{textoRestante(ev.cierre, ahora)}
        </li>
      )}
      {['pendiente', 'en_curso', 'mejorable'].includes(ev.estado) && (
        <li className="flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">replay</span>{textoIntentos(ev)}
        </li>
      )}
      {ev.tiempoLimite && POR_HACER.includes(ev.estado) && (
        <li className="flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">timer</span>{ev.tiempoLimite} min para responder
        </li>
      )}
      {ev.mejor != null && (
        <li className="flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">grading</span>Tu mejor calificación: {ev.mejor.toFixed(1)}
        </li>
      )}
    </ul>
  );
}

function BotonIniciar({ ev, iniciar, tamano = 'sm' }) {
  if (!['pendiente', 'en_curso', 'mejorable'].includes(ev.estado)) return null;
  const retomar = ev.estado === 'en_curso';
  return (
    <Boton tamano={tamano} variante={ev.estado === 'mejorable' ? 'secundario' : 'primario'} icono={retomar ? 'resume' : 'play_circle'}
      onClick={() => iniciar(ev.registro)} aria-label={`${retomar ? 'Retomar' : ev.estado === 'mejorable' ? 'Volver a presentar' : 'Iniciar'} ${ev.nombre}`}>
      {retomar ? 'Retomar' : ev.estado === 'mejorable' ? 'Volver a presentar' : 'Iniciar'}
    </Boton>
  );
}

/**
 * 6.6 Calendario de pendientes: las evaluaciones del estudiante por fecha de cierre en vista de semana,
 * con el tiempo restante y los intentos que le quedan; lo próximo arriba y las que no tienen fecha aparte.
 */
function VistaCalendario({ lista, porExamen, cargando, iniciar, irAEvaluaciones }) {
  const ahora = useAhora();
  const [lunes, setLunes] = useState(() => inicioDeSemana(new Date()));
  const evaluaciones = evaluacionesDelCalendario(lista, porExamen);
  const dias = diasDeSemana(lunes);
  const esEstaSemana = mismoDia(lunes, inicioDeSemana(ahora));
  const moverSemana = (semanas) => setLunes((l) => new Date(l.getFullYear(), l.getMonth(), l.getDate() + 7 * semanas));

  const porHacer = evaluaciones.filter((e) => POR_HACER.includes(e.estado) && (!e.cierre || e.cierre > ahora));
  const proxima = porHacer.find((e) => e.cierre) ?? null;
  const finDeSemana = new Date(dias[6].getFullYear(), dias[6].getMonth(), dias[6].getDate() + 1);
  const enLaSemana = evaluaciones.filter((e) => e.cierre && e.cierre >= lunes && e.cierre < finDeSemana);
  const sinFecha = evaluaciones.filter((e) => !e.cierre && ['pendiente', 'en_curso', 'mejorable'].includes(e.estado));

  const encabezado = (
    <Tarjeta className="mb-6">
      <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Calendario</h2>
      <p className="text-gray-500 dark:text-gray-400">Tus evaluaciones por fecha de cierre, con el tiempo que te queda y tus intentos.</p>
      {!cargando && evaluaciones.length > 0 && (
        <p className="mt-3 text-sm text-gray-700 dark:text-gray-200">
          {porHacer.length === 0
            ? 'No tienes evaluaciones por hacer.'
            : <>Tienes <strong>{porHacer.length} {porHacer.length === 1 ? 'evaluación por hacer' : 'evaluaciones por hacer'}</strong>.</>}
        </p>
      )}
    </Tarjeta>
  );

  if (cargando && !lista.length) return <>{encabezado}<EsqueletoLista texto="Cargando tu calendario..." /></>;
  if (!evaluaciones.length) {
    return (
      <>
        {encabezado}
        <Tarjeta relleno="ninguno" className="flex flex-col items-center text-center p-16">
          <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4" aria-hidden="true">calendar_month</span>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No tienes evaluaciones</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">Cuando tus docentes publiquen evaluaciones en tus clases, aquí verás cuándo cierra cada una.</p>
          <Boton onClick={irAEvaluaciones}>Ir a mis evaluaciones</Boton>
        </Tarjeta>
      </>
    );
  }

  return (
    <div className="pb-16">
      {encabezado}

      {/* LO PRÓXIMO */}
      {proxima && (
        <Tarjeta className={`mb-6 border-l-4 ${esUrgente(proxima.cierre, ahora) ? 'border-l-red-500' : 'border-l-marca-500'}`}>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">Lo próximo que cierra</p>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">{proxima.nombre}</h3>
              {proxima.materia && <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{proxima.materia}</p>}
              <Detalle ev={proxima} ahora={ahora} conFecha />
            </div>
            <BotonIniciar ev={proxima} iniciar={iniciar} tamano="md" />
          </div>
        </Tarjeta>
      )}

      {/* SEMANA */}
      <Tarjeta como="section" aria-labelledby="titulo-semana">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 id="titulo-semana" className="text-lg font-bold text-gray-900 dark:text-white">
            {esEstaSemana ? 'Esta semana' : 'Semana'} <span className="font-normal text-gray-500 dark:text-gray-400">· {formatearSemana(lunes)}</span>
          </h3>
          <div className="flex items-center gap-1">
            <Boton variante="sutil" tamano="sm" icono="chevron_left" onClick={() => moverSemana(-1)} aria-label="Semana anterior" />
            {!esEstaSemana && <Boton variante="texto" tamano="sm" onClick={() => setLunes(inicioDeSemana(new Date()))}>Hoy</Boton>}
            <Boton variante="sutil" tamano="sm" icono="chevron_right" onClick={() => moverSemana(1)} aria-label="Semana siguiente" />
          </div>
        </div>

        <ol className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-7 gap-2">
          {dias.map((dia) => {
            const hoy = mismoDia(dia, ahora);
            const delDia = enLaSemana.filter((e) => mismoDia(e.cierre, dia));
            return (
              <li key={dia.toISOString()}
                className={`rounded-xl border p-2 md:min-h-[9rem] ${hoy ? 'border-marca-400 bg-marca-50/50 dark:border-marca-600 dark:bg-marca-900/10' : 'border-gray-100 dark:border-gray-700'} ${delDia.length ? '' : 'hidden md:block'}`}>
                <p className={`m-0 mb-2 text-xs font-bold capitalize ${hoy ? 'text-marca-700 dark:text-marca-300' : 'text-gray-500 dark:text-gray-400'}`}>
                  {formatearDiaCorto(dia)}{hoy && <span className="normal-case"> · hoy</span>}
                </p>
                <ul className="m-0 p-0 list-none space-y-2">
                  {delDia.map((ev) => (
                    <li key={ev.id} className={`rounded-lg p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 ${['entregada', 'perdida'].includes(ev.estado) ? 'opacity-70' : ''}`}>
                      <p className="m-0 text-sm font-bold text-gray-900 dark:text-white break-words">{ev.nombre}</p>
                      <div className="my-1"><ChipEstado estado={ev.estado} /></div>
                      <Detalle ev={ev} ahora={ahora} />
                      <div className="mt-2"><BotonIniciar ev={ev} iniciar={iniciar} /></div>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
        {enLaSemana.length === 0 && (
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Ninguna evaluación cierra esta semana.</p>
        )}
      </Tarjeta>

      {/* SIN FECHA */}
      {sinFecha.length > 0 && (
        <Tarjeta como="section" className="mt-6" aria-labelledby="titulo-sin-fecha">
          <h3 id="titulo-sin-fecha" className="text-lg font-bold text-gray-900 dark:text-white mb-1">Sin fecha límite</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">Puedes presentarlas cuando quieras.</p>
          <ul className="m-0 p-0 list-none divide-y divide-gray-100 dark:divide-gray-700">
            {sinFecha.map((ev) => (
              <li key={ev.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="m-0 font-bold text-gray-900 dark:text-white">{ev.nombre}</p>
                  <div className="my-1"><ChipEstado estado={ev.estado} /></div>
                  <Detalle ev={ev} ahora={ahora} />
                </div>
                <BotonIniciar ev={ev} iniciar={iniciar} />
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
    </div>
  );
}

export default VistaCalendario;
