import React, { useEffect, useRef, useState } from 'react';
import FuenteDocumento from '../ui/FuenteDocumento';
import { textoRacha } from '../../utils/logros';
import { TextoNota } from '../ui/NotaPersonal';
import RespuestaCorta from '../ui/RespuestaCorta';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { EsqueletoPagina } from '../ui/Esqueleto';
import { esCorta, nombreTipo } from '../../utils/tipos';
import { textoOpcion } from '../../utils/orden';
import { textoDias, textoFechaDia } from '../../utils/repaso';

/** El estudiante está escribiendo o hay un diálogo abierto: los atajos no deben actuar. */
const atajosBloqueados = (evento) =>
  ['INPUT', 'TEXTAREA', 'SELECT'].includes(evento.target?.tagName) || !!document.querySelector('[role="dialog"]');

const ETAPAS = ['Primer repaso', 'Segundo repaso', 'Último repaso'];

function Explicacion({ intervalos = [1, 3, 7] }) {
  return (
    <p className="text-sm text-gray-500 dark:text-gray-400">
      Las preguntas que fallas en tus evaluaciones vuelven {intervalos.map((d) => (d === 1 ? 'al día siguiente' : `a los ${d} días`)).join(', ').replace(/, ([^,]*)$/, ' y $1')}.
      Si la aciertas, la siguiente vez tarda más; si la fallas, vuelve a empezar. Al acertarla en el último repaso, ya la dominas.
      No cuenta para tu calificación.
    </p>
  );
}

/**
 * 6.2 Repaso espaciado: las tarjetas de hoy, una a la vez. En las de opciones se elige y se corrige al
 * instante; en las de respuesta corta se piensa la respuesta, se muestra la modelo y el estudiante dice si la sabía.
 * Teclado: 1 a 4 eligen la opción; Enter pasa a la siguiente.
 */
function VistaRepaso({ datos, error, repasar, recargar, irAEvaluaciones, irAProgreso }) {
  const [actual, setActual] = useState(0);
  const [elegida, setElegida] = useState(null);
  const [revelada, setRevelada] = useState(false); // respuesta corta: ya vio la respuesta modelo
  const [resultados, setResultados] = useState({}); // { tarjetaId: { bien, dias, dominada } }
  const [enviando, setEnviando] = useState(null); // 'bien' | 'mal' mientras se guarda
  const [errorEnvio, setErrorEnvio] = useState(null);
  const [pendienteEnvio, setPendienteEnvio] = useState(null); // 'bien' | 'mal' si falló el envío
  const [racha, setRacha] = useState(null); // 6.12: su racha después del último repaso
  const titulo = useRef(null);

  const tarjetas = datos?.tarjetas ?? [];
  const tarjeta = tarjetas[actual];
  const pregunta = tarjeta?.pregunta;
  const corta = pregunta && esCorta(pregunta);
  const resultado = tarjeta && resultados[tarjeta.id];
  const terminado = datos && actual >= tarjetas.length;

  const enviar = async (valor) => {
    if (!tarjeta || enviando || resultado) return;
    setEnviando(valor);
    setErrorEnvio(null);
    try {
      const respuesta = await repasar(tarjeta.id, valor);
      setResultados((previos) => ({ ...previos, [tarjeta.id]: { bien: valor === 'bien', dias: respuesta.dias, dominada: respuesta.dominada } }));
      if (respuesta.racha) setRacha(respuesta.racha);
      setPendienteEnvio(null);
    } catch (err) {
      setErrorEnvio(err.message);
      setPendienteEnvio(valor);
    } finally {
      setEnviando(null);
    }
  };

  const elegir = (opcion) => {
    if (corta || elegida !== null || enviando) return;
    setElegida(opcion);
    enviar(opcion === pregunta.respuesta_correcta ? 'bien' : 'mal');
  };

  const siguiente = () => {
    if (!resultado) return;
    setActual((i) => i + 1);
    setElegida(null);
    setRevelada(false);
    setErrorEnvio(null);
  };

  // Atajos de teclado
  const manejar = useRef(null);
  useEffect(() => {
    manejar.current = (evento) => {
      if (!pregunta || evento.ctrlKey || evento.metaKey || evento.altKey || atajosBloqueados(evento)) return;
      const numero = Number(evento.key);
      if (!corta && Number.isInteger(numero) && numero >= 1 && numero <= tarjeta.opciones.length) {
        evento.preventDefault();
        elegir(tarjeta.opciones[numero - 1]);
      } else if (evento.key === 'Enter' && resultado && evento.target?.tagName !== 'BUTTON') {
        evento.preventDefault();
        siguiente();
      }
    };
  });
  useEffect(() => {
    const escuchar = (evento) => manejar.current?.(evento);
    document.addEventListener('keydown', escuchar);
    return () => document.removeEventListener('keydown', escuchar);
  }, []);

  // Al cambiar de tarjeta o terminar, el foco vuelve al encabezado (lector de pantalla y teclado)
  useEffect(() => { titulo.current?.focus(); }, [actual]);

  if (error) {
    return (
      <Tarjeta relleno="ninguno" className="max-w-3xl mx-auto p-10 text-center">
        <p className="text-red-600 dark:text-red-400 font-bold mb-6">{error}</p>
        <Boton variante="secundario" onClick={recargar}>Intentar de nuevo</Boton>
      </Tarjeta>
    );
  }
  if (!datos) return <EsqueletoPagina texto="Cargando tu repaso..." bloques={1} className="max-w-3xl mx-auto" />;

  const encabezado = (texto, subtitulo) => (
    <div className="mb-6">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-marca-600 dark:text-marca-400">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">style</span> Repaso
      </p>
      <h2 ref={titulo} tabIndex={-1} className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1 outline-none">{texto}</h2>
      {subtitulo && <p className="text-gray-500 dark:text-gray-400 mt-1">{subtitulo}</p>}
    </div>
  );

  // ---------- SIN TARJETAS HOY / TERMINADO ----------
  if (tarjetas.length === 0 || terminado) {
    const valores = Object.values(resultados);
    const bien = valores.filter((r) => r.bien).length;
    const dominadasHoy = valores.filter((r) => r.dominada).length;
    const quedan = datos.pendientes - valores.length; // había más de las de una sesión
    return (
      <div className="max-w-3xl mx-auto pb-16">
        {encabezado(terminado && tarjetas.length ? 'Repaso de hoy terminado' : 'No tienes tarjetas para hoy')}
        <Tarjeta relleno="lg" className="space-y-4">
          {terminado && tarjetas.length > 0 ? (
            <>
              <p className="text-4xl font-black text-gray-900 dark:text-white">{bien} <span className="text-xl text-gray-400">de {valores.length} bien</span></p>
              <p className="text-gray-600 dark:text-gray-300">
                {bien === valores.length ? 'Las recordaste todas.' : 'Las que fallaste vuelven mañana: repasa su retroalimentación.'}
                {dominadasHoy > 0 && ` Dominaste ${dominadasHoy === 1 ? 'una pregunta' : `${dominadasHoy} preguntas`}: ya no volverán.`}
              </p>
              {racha?.actual > 0 && (
                <p className="flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-300 m-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">local_fire_department</span>
                  {textoRacha(racha).titulo}.
                  {irAProgreso && (
                    <button type="button" onClick={irAProgreso} className="font-bold text-marca-600 dark:text-marca-400 bg-transparent border-none cursor-pointer p-0 hover:underline">
                      Ver mis logros
                    </button>
                  )}
                </p>
              )}
            </>
          ) : (
            <p className="text-gray-600 dark:text-gray-300">
              {datos.proximas + datos.dominadas === 0
                ? 'Cuando falles alguna pregunta en una evaluación (y tu docente muestre las respuestas), aparecerá aquí para repasarla.'
                : datos.siguiente_dia
                  ? `Tu próximo repaso es el ${textoFechaDia(datos.siguiente_dia)}.`
                  : 'Ya dominas todas las preguntas que habías fallado.'}
            </p>
          )}
          <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-bold text-gray-700 dark:text-gray-200">
            {/* Las que estaban en repaso, menos las que dominó hoy */}
            <span>{datos.pendientes + datos.proximas - dominadasHoy} en repaso</span>
            <span>{datos.dominadas + dominadasHoy} dominadas</span>
          </p>
          <Explicacion intervalos={datos.intervalos} />
          <div className="flex flex-wrap gap-3 pt-2">
            {quedan > 0 && <Boton icono="style" onClick={() => { setActual(0); setResultados({}); recargar(); }}>Repasar {quedan} más</Boton>}
            <Boton variante="secundario" onClick={irAEvaluaciones}>Mis evaluaciones</Boton>
          </div>
        </Tarjeta>
      </div>
    );
  }

  // ---------- TARJETA ACTUAL ----------
  const bien = resultado?.bien;
  return (
    <div className="max-w-3xl mx-auto pb-16">
      {encabezado(`Tarjeta ${actual + 1} de ${tarjetas.length}`, `${tarjeta.examen}${tarjeta.materia ? ` · ${tarjeta.materia}` : ''}`)}

      <div className="flex gap-1.5 mb-6" aria-hidden="true">
        {tarjetas.map((t, i) => {
          const r = resultados[t.id];
          const color = r ? (r.bien ? 'bg-green-500' : 'bg-red-500') : i === actual ? 'bg-marca-300 dark:bg-marca-700' : 'bg-gray-200 dark:bg-gray-700';
          return <span key={t.id} className={`h-2 flex-1 rounded-full ${color}`}></span>;
        })}
      </div>

      <Tarjeta como="section" relleno="lg" aria-labelledby="enunciado-repaso">
        <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
          <span>{ETAPAS[tarjeta.etapa] ?? ETAPAS[0]}</span>
          {pregunta.tipo && pregunta.tipo !== 'opcion_multiple' && <span>· {nombreTipo(pregunta)}</span>}
        </p>
        <h3 id="enunciado-repaso" className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-6">{pregunta.pregunta}</h3>

        {corta ? (
          revelada ? (
            <div className="space-y-4">
              <RespuestaCorta pregunta={pregunta} modo="vista" />
              {!resultado && (
                <div>
                  <p className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">¿Tu respuesta decía lo mismo?</p>
                  <div className="flex flex-wrap gap-3">
                    <Boton variante="exito" icono="check" onClick={() => enviar('bien')} cargando={enviando === 'bien'} disabled={!!enviando}>La sabía</Boton>
                    <Boton variante="secundario" icono="close" onClick={() => enviar('mal')} cargando={enviando === 'mal'} disabled={!!enviando}>No la sabía</Boton>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">Piensa (o escribe en un papel) tu respuesta y luego compárala con la respuesta modelo.</p>
              <Boton icono="visibility" onClick={() => setRevelada(true)}>Mostrar la respuesta</Boton>
            </div>
          )
        ) : (
          <div role="radiogroup" aria-labelledby="enunciado-repaso" className="space-y-3">
            {tarjeta.opciones.map((opcion, i) => {
              const esElegida = opcion === elegida;
              const esCorrecta = opcion === pregunta.respuesta_correcta;
              const respondida = elegida !== null;
              let estilo = 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50';
              if (respondida) {
                estilo = esCorrecta
                  ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-bold'
                  : esElegida
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300'
                    : 'border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 opacity-60';
              }
              return (
                <button key={opcion} type="button" role="radio" aria-checked={esElegida} aria-disabled={respondida || undefined}
                  onClick={() => elegir(opcion)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-marca-400 ${respondida ? 'cursor-default' : 'cursor-pointer'} ${estilo}`}>
                  <span aria-hidden="true" className="hidden md:inline-flex w-6 h-6 shrink-0 items-center justify-center rounded-md border border-gray-200 dark:border-gray-600 text-xs font-bold text-gray-500 dark:text-gray-400">
                    {i + 1}
                  </span>
                  {/* Barajadas: sin la letra "a)" de la IA */}
                  <span className="flex-1 text-gray-800 dark:text-gray-100">{textoOpcion(pregunta, opcion, true)}</span>
                  {respondida && (esCorrecta || esElegida) && (
                    <>
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{esCorrecta ? 'check_circle' : 'cancel'}</span>
                      <span className="sr-only">{esCorrecta && esElegida ? ' (tu respuesta, correcta)' : esCorrecta ? ' (respuesta correcta)' : ' (tu respuesta, incorrecta)'}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {errorEnvio && (
          <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm font-bold text-red-600 dark:text-red-400">{errorEnvio}</p>
            {pendienteEnvio && <Boton variante="secundario" tamano="sm" icono="refresh" onClick={() => enviar(pendienteEnvio)} cargando={!!enviando}>Reintentar</Boton>}
          </div>
        )}

        {resultado && (
          <div className="mt-6 space-y-4" aria-live="polite">
            <p className={`flex items-center gap-2 font-bold ${bien ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
              <span className="material-symbols-outlined" aria-hidden="true">{resultado.dominada ? 'workspace_premium' : bien ? 'task_alt' : 'replay'}</span>
              {resultado.dominada
                ? '¡La dominas! Ya no volverá.'
                : bien ? `Bien. Volverá ${textoDias(resultado.dias)}.` : `Volverá ${textoDias(resultado.dias)} para que la repases.`}
            </p>
            {pregunta.justificacion_pedagogica && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-100 dark:border-yellow-800/50">
                <h4 className="flex items-center gap-2 font-bold text-yellow-800 dark:text-yellow-300 mb-1 text-sm">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lightbulb</span> Retroalimentación
                </h4>
                <p className="text-sm text-yellow-900 dark:text-yellow-200 leading-relaxed">{pregunta.justificacion_pedagogica}</p>
              </div>
            )}
            <FuenteDocumento fuente={pregunta.fuente} fallo={!bien} />
            {tarjeta.nota && <TextoNota texto={tarjeta.nota} />}
          </div>
        )}
      </Tarjeta>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6">
        <p className={`${corta ? 'invisible' : 'hidden md:block'} text-xs text-gray-500 dark:text-gray-400`}>
          Atajos: <kbd className="font-mono font-bold">1</kbd>–<kbd className="font-mono font-bold">{tarjeta.opciones.length || 4}</kbd> eligen;
          {' '}<kbd className="font-mono font-bold">Enter</kbd> continúa.
        </p>
        <Boton className="ml-auto" iconoFinal="arrow_forward" onClick={siguiente} disabled={!resultado}>
          {actual === tarjetas.length - 1 ? 'Terminar' : 'Siguiente'}
        </Boton>
      </div>
    </div>
  );
}

export default VistaRepaso;
