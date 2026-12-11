import React, { useState, useEffect, useRef } from 'react';
import FuenteDocumento from '../ui/FuenteDocumento';
import { SelectorSeguridad, EtiquetaSeguridad } from '../ui/SeguridadRespuesta';
import ValoracionPregunta from '../ui/ValoracionPregunta';
import { esGenerada } from '../../utils/valoraciones';
import { useTecladoExamen, idOpcion } from '../../hooks/useTecladoExamen';
import BotonPracticar from '../ui/BotonPracticar';
import RegenerarPregunta from './RegenerarPregunta';
import VersionEquivalente from './VersionEquivalente';
import { estadoVariantes } from '../../api/cuestionarios';
import { formatearReloj } from '../../utils/configuracion';
import { textoOpcion } from '../../utils/orden';
import { TIPOS_PREGUNTA, esCorta, esVerdaderoFalso, estaRespondida, fraccionDeAcierto, nombreTipo, tipoDe } from '../../utils/tipos';
import RespuestaCorta from '../ui/RespuestaCorta';
import Boton from '../ui/Boton';
import Insignia from '../ui/Insignia';
import MapaPreguntas from './MapaPreguntas';
import { borrarMarcas, guardarMarcas, leerMarcas } from '../../utils/marcas';
import { useLecturaVoz } from '../../hooks/useLecturaVoz';
import { textoParaLeer } from '../../utils/ajustes';

/** Indicador del guardado automático de las respuestas en curso. */
const ESTADOS_GUARDADO = {
  pendiente: { icono: 'edit', texto: 'Cambios sin guardar', clase: 'text-gray-500 dark:text-gray-400' },
  guardando: { icono: 'cloud_sync', texto: 'Guardando...', clase: 'text-gray-500 dark:text-gray-400' },
  guardado: { icono: 'cloud_done', texto: 'Respuestas guardadas', clase: 'text-green-700 dark:text-green-400' },
  error: { icono: 'cloud_off', texto: 'Sin conexión: se reintentará', clase: 'text-amber-700 dark:text-amber-400' },
};

function EstadoGuardado({ estado }) {
  const info = ESTADOS_GUARDADO[estado];
  if (!info) return null;
  return (
    <span className={`flex items-center gap-1 text-xs font-bold ${info.clase}`}>
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{info.icono}</span> {info.texto}
    </span>
  );
}

const irAPregunta = (indice) => {
  const tarjeta = document.getElementById(`pregunta-${indice}`);
  tarjeta?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  tarjeta?.focus({ preventScroll: true });
};

function VistaExamen({
  rol,
  examenActivo,
  modoEdicion,
  setModoEdicion,
  setModalAlertaEdicion,
  examenTerminado,
  calcularCalificacion,
  respuestasUsuario,
  eliminarPregunta,
  actualizarPregunta,
  actualizarOpcion,
  reemplazarPregunta, // docente, en edición: (índice, pregunta) => usa la versión que propuso la IA
  seleccionarOpcion,
  seguridad = {},
  marcarSeguridad,
  valorarPregunta, // docente: (índice, util, motivo) => calidad del generador
  adoptarVariantes, // docente (2.6): (preguntas del backend) => toma sus versiones equivalentes
  notificar,
  agregarPreguntaVacia,
  guardarEdicionEnBackend,
  intentarEntregarEvaluacion,
  salirDelExamen,
  modoExamenActivo,
  reiniciarExamen,
  revisarIntento, // estudiante, al terminar: abre la revisión del intento en Mis resultados
  intentoId, // estudiante, al terminar: id del intento entregado (para "Practicar lo que fallé")
  entregando = false,
  preguntaInicial = null, // índice al que se desplaza al abrir (p. ej. "Editar esta pregunta")
  // Configuración del examen (4.1)
  segundosLimite = null, // segundos que quedaban al iniciar (null = sin límite); al llegar a cero se entrega solo
  entregarPorTiempo,
  correccionVisible = true, // false: el docente no muestra (todavía) las respuestas; solo la calificación
  textoSinCorreccion = '',
  fueraDeTiempo = false,
  estadoGuardado = null, // borrador en el servidor: 'pendiente' | 'guardando' | 'guardado' | 'error'
  // 5.11 (docente, en edición): ordenar, duplicar y deshacer
  moverPregunta,
  duplicarPregunta,
  deshacer,
  ultimoCambio = null, // descripción del último cambio que se puede deshacer
  claveMarcas = null, // 5.12 (estudiante): id del inicio, para recordar las marcas "para revisar" en este navegador
  ajustes = null, // 6.10 (estudiante): { letra_grande, lectura_voz, tiempo_extra } que le asignó su docente
}) {
  // --- 5.11: ARRASTRAR PARA REORDENAR ---
  const [agarrada, setAgarrada] = useState(null); // la tarjeta se vuelve arrastrable solo desde su agarradera
  const [arrastrando, setArrastrando] = useState(null);
  const [destino, setDestino] = useState(null); // { indice, despues }
  const [avisoOrden, setAvisoOrden] = useState('');
  const terminarArrastre = () => { setAgarrada(null); setArrastrando(null); setDestino(null); };
  const mover = (desde, hasta) => {
    moverPregunta(desde, hasta);
    setAvisoOrden(`Pregunta ${desde + 1} movida a la posición ${hasta + 1}.`);
  };
  const soltar = () => {
    if (arrastrando !== null && destino) {
      let hasta = destino.indice + (destino.despues ? 1 : 0);
      if (arrastrando < hasta) hasta -= 1;
      if (hasta !== arrastrando) mover(arrastrando, hasta);
    }
    terminarArrastre();
  };

  // Si se suelta el puntero sin arrastrar (aunque sea fuera de la agarradera), la tarjeta deja de ser arrastrable
  useEffect(() => {
    if (agarrada === null || arrastrando !== null) return undefined;
    const soltarAgarradera = () => setAgarrada(null);
    window.addEventListener('pointerup', soltarAgarradera);
    return () => window.removeEventListener('pointerup', soltarAgarradera);
  }, [agarrada, arrastrando]);

  // Ctrl+Z (o Cmd+Z) deshace el último cambio, salvo dentro de un campo de texto (ahí deshace lo escrito)
  useEffect(() => {
    if (!modoEdicion || !deshacer) return undefined;
    const alTeclear = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
      const destinoTecla = e.target;
      if (destinoTecla.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      deshacer();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [modoEdicion, deshacer]);

  // --- 2.6: VERSIONES EQUIVALENTES (docente, vista previa) ---
  const revisaVersiones = rol === 'docente' && !modoEdicion && !examenTerminado && !modoExamenActivo && !!adoptarVariantes;
  const [estadosVersiones, setEstadosVersiones] = useState(null); // { id de pregunta: 'lista' | 'desactualizada' | 'sin' }
  const preguntasGuardadas = examenActivo.preguntas_json;
  useEffect(() => {
    if (!revisaVersiones || !examenActivo.id) return undefined;
    let vigente = true;
    estadoVariantes(examenActivo.id)
      .then((datos) => { if (vigente) setEstadosVersiones(datos.estados); })
      .catch(() => {});
    return () => { vigente = false; };
  }, [revisaVersiones, examenActivo.id, preguntasGuardadas]);
  const equivalentesActivas = !!(examenActivo.configuracion?.preguntas_equivalentes ?? examenActivo.preguntas_equivalentes);
  const alCambiarVersiones = (datos) => {
    setEstadosVersiones(datos.estados);
    adoptarVariantes(datos.preguntas_json);
  };

  // --- LÓGICA DEL CRONÓMETRO ---
  const [tiempoSegundos, setTiempoSegundos] = useState(0);

  // Reiniciar el reloj si se reintenta el examen (cuando se limpian las respuestas).
  // Se ajusta el estado durante el render al cambiar las props, en lugar de usar un efecto:
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [propsPrevias, setPropsPrevias] = useState({ examenTerminado, respuestasUsuario });
  if (propsPrevias.examenTerminado !== examenTerminado || propsPrevias.respuestasUsuario !== respuestasUsuario) {
    setPropsPrevias({ examenTerminado, respuestasUsuario });
    if (!examenTerminado && Object.keys(respuestasUsuario).length === 0) {
      setTiempoSegundos(0);
    }
  }

  useEffect(() => {
    if (preguntaInicial == null) return;
    document.getElementById(`pregunta-${preguntaInicial}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [preguntaInicial]);

  // Ejecutar el reloj solo si es estudiante, está en el examen y no ha terminado
  useEffect(() => {
    let intervalo = null;
    if (modoExamenActivo && !examenTerminado) {
      intervalo = setInterval(() => {
        setTiempoSegundos((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(intervalo); // Detener el reloj
    }
    return () => clearInterval(intervalo); // Limpieza de memoria
  }, [modoExamenActivo, examenTerminado]);

  // Convertir segundos a formato MM:SS
  const formatearTiempo = (totalSegundos) => {
    const minutos = Math.floor(totalSegundos / 60).toString().padStart(2, '0');
    const segundos = (totalSegundos % 60).toString().padStart(2, '0');
    return `${minutos}:${segundos}`;
  };

  // --- TECLADO Y ACCESIBILIDAD ---
  const preguntas = examenActivo.preguntas_json;
  const respondiendo = modoExamenActivo && !examenTerminado;
  const { actual, setActual, teclasOpciones } = useTecladoExamen({
    activo: respondiendo && !entregando,
    preguntas,
    respuestas: respuestasUsuario,
    seleccionar: seleccionarOpcion,
  });
  // --- 6.10: AJUSTES DEL ESTUDIANTE ---
  // Letra grande: todo el texto escala (Tailwind usa rem) mientras responde; puede apagarla si le estorba.
  const [letraGrande, setLetraGrande] = useState(!!ajustes?.letra_grande);
  const agrandar = letraGrande && modoExamenActivo;
  useEffect(() => {
    if (!agrandar) return undefined;
    const raiz = document.documentElement;
    const previo = raiz.style.fontSize;
    raiz.style.fontSize = '125%';
    return () => { raiz.style.fontSize = previo; };
  }, [agrandar]);
  // Lectura en voz alta con la voz del navegador
  const voz = useLecturaVoz();
  const conVoz = !!ajustes?.lectura_voz && voz.disponible && modoExamenActivo;
  const { detener: detenerVoz } = voz;
  useEffect(() => { if (examenTerminado) detenerVoz(); }, [examenTerminado, detenerVoz]);

  // Cuenta regresiva: al agotarse el tiempo se entrega lo que haya (el servidor tiene la última palabra)
  const restante = segundosLimite == null ? null : segundosLimite - tiempoSegundos;
  const agotado = respondiendo && restante !== null && restante <= 0;
  const alAgotarse = useRef(entregarPorTiempo);
  useEffect(() => { alAgotarse.current = entregarPorTiempo; });
  useEffect(() => { if (agotado) alAgotarse.current?.(); }, [agotado]);
  const pocoTiempo = restante !== null && restante <= 60;

  // --- 5.12: MARCAR PARA REVISAR DESPUÉS (solo del estudiante; no va al servidor) ---
  const [marcadas, setMarcadas] = useState(() => new Set(leerMarcas(claveMarcas)));
  const alternarMarca = (indice) => setMarcadas((actuales) => {
    const nuevas = new Set(actuales);
    if (nuevas.has(indice)) nuevas.delete(indice);
    else nuevas.add(indice);
    guardarMarcas(claveMarcas, [...nuevas].sort((a, b) => a - b));
    return nuevas;
  });
  useEffect(() => { if (examenTerminado) borrarMarcas(claveMarcas); }, [examenTerminado, claveMarcas]);
  const primeraMarcada = preguntas.findIndex((_, i) => marcadas.has(i));

  const nRespondidas = preguntas.filter((_, i) => estaRespondida(respuestasUsuario[i])).length;
  const primeraSinResponder = preguntas.findIndex((_, i) => !estaRespondida(respuestasUsuario[i]));

  // Al entregar, el foco pasa al resumen para que el lector de pantalla lo anuncie.
  const tituloResultado = useRef(null);
  useEffect(() => {
    if (examenTerminado && rol === 'estudiante') tituloResultado.current?.focus();
  }, [examenTerminado, rol]);

  // --- LÓGICA DE CALIFICACIONES ---
  const resultados = examenTerminado ? calcularCalificacion() : { obtenido: 0, total: 0 };
  const porcentaje = resultados.total > 0 ? Math.round((resultados.obtenido / resultados.total) * 100) : 0;
  const calificacionBase10 = resultados.total > 0 ? ((resultados.obtenido / resultados.total) * 10).toFixed(1) : "0.0";
  // Con la corrección oculta no se sabe (ni se muestra) qué preguntas falló
  const conCorreccion = examenTerminado && correccionVisible;
  // 4.2: en las cortas, `calificacion_corta` es lo que calificó la IA (o el docente); cuenta como fallada si no valió completo
  const fraccion = (p, i) => fraccionDeAcierto(p, respuestasUsuario[i], p.calificacion_corta);
  const falladas = conCorreccion
    ? preguntas.map((p, i) => (fraccion(p, i) >= 1 ? null : i)).filter((i) => i !== null)
    : [];
  const erroresConSeguridad = falladas.filter((i) => seguridad[i] === true).length;

  return (
    <div className={`mx-auto ${modoExamenActivo ? 'max-w-4xl py-6' : 'max-w-4xl'}`}>
      
      {/* CABECERA DEL EXAMEN */}
      <div className={`bg-white dark:bg-gray-800 rounded-3xl p-5 sm:p-8 mb-6 ${modoExamenActivo ? 'border-b-4 border-b-marca-600 shadow-sm' : 'border border-gray-100 dark:border-gray-700 shadow-sm'}`}>
        <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-2">{examenActivo.nombre_examen || examenActivo.nombre_documento}</h2>
            <div className="flex flex-wrap items-center gap-4 text-gray-500 dark:text-gray-400 font-medium text-sm">
              <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">category</span> {examenActivo.materia || 'General'}</span>
              <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">format_list_numbered</span> {examenActivo.preguntas_json.length} Preguntas</span>
            </div>
          </div>
          
          {/* Reloj en vivo para el estudiante */}
          {modoExamenActivo && !examenTerminado && restante === null && (
            <div role="timer" aria-label={`Tiempo transcurrido: ${formatearTiempo(tiempoSegundos)}`} className="flex items-center gap-2 bg-marca-50 dark:bg-marca-900/30 text-marca-700 dark:text-marca-300 px-4 py-2 rounded-xl font-bold border border-marca-100 dark:border-marca-800 text-lg">
              <span className="material-symbols-outlined" aria-hidden="true">timer</span>
              <span aria-hidden="true">{formatearTiempo(tiempoSegundos)}</span>
            </div>
          )}
          {/* Con tiempo límite: cuenta regresiva (en rojo el último minuto) */}
          {modoExamenActivo && !examenTerminado && restante !== null && (
            <div
              role="timer"
              aria-label={`Tiempo restante: ${formatearReloj(restante)}`}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold border text-lg ${pocoTiempo
                ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 animate-pulse'
                : 'bg-marca-50 dark:bg-marca-900/30 text-marca-700 dark:text-marca-300 border-marca-100 dark:border-marca-800'}`}
            >
              <span className="material-symbols-outlined" aria-hidden="true">hourglass_bottom</span>
              <span aria-hidden="true">{formatearReloj(restante)}</span>
              <span className="text-xs font-medium" aria-hidden="true">restantes</span>
              {/* Aviso único para lectores de pantalla */}
              <span className="sr-only" aria-live="assertive">{pocoTiempo ? 'Queda menos de un minuto.' : ''}</span>
            </div>
          )}

          {/* 6.10: el estudiante con letra grande puede apagarla o volver a encenderla */}
          {modoExamenActivo && ajustes?.letra_grande && (
            <Boton
              variante="secundario"
              icono="format_size"
              aria-pressed={letraGrande}
              onClick={() => setLetraGrande((v) => !v)}
              title={letraGrande ? 'Volver al tamaño normal' : 'Agrandar la letra'}
            >
              {letraGrande ? 'Letra normal' : 'Letra grande'}
            </Boton>
          )}

          {rol === 'docente' && !modoExamenActivo && (
            <div className="flex items-center gap-3">
              <Boton variante="secundario" onClick={salirDelExamen}>
                Volver
              </Boton>
              {modoEdicion && deshacer && (
                <Boton
                  variante="secundario"
                  icono="undo"
                  onClick={deshacer}
                  disabled={!ultimoCambio}
                  title={ultimoCambio ? `Deshacer: ${ultimoCambio} (Ctrl+Z)` : 'No hay cambios para deshacer'}
                >
                  Deshacer
                </Boton>
              )}
              {modoEdicion ? (
                <Boton variante="exito" icono="save" onClick={guardarEdicionEnBackend}>
                  Guardar
                </Boton>
              ) : (
                <Boton icono="edit" onClick={() => { examenActivo.publicado ? setModalAlertaEdicion(true) : setModoEdicion(true) }}>
                  Editar
                </Boton>
              )}
            </div>
          )}
        </div>

        {/* Atajos de teclado (solo en pantallas donde suele haber teclado) */}
        {respondiendo && (
          <p className="hidden md:flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">keyboard</span>
            <span>
              Atajos: <kbd className="font-mono font-bold">1</kbd>–<kbd className="font-mono font-bold">{Math.max(...preguntas.map((p) => p.opciones.length), 1)}</kbd> eligen
              una opción de la pregunta actual; las flechas cambian de opción; <kbd className="font-mono font-bold">Tab</kbd> pasa a lo siguiente.
            </span>
          </p>
        )}
      </div>

      {/* PANTALLA DE RESULTADOS DEL ESTUDIANTE */}
      {examenTerminado && rol === 'estudiante' && (
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-10 mb-8 text-center border border-gray-100 dark:border-gray-700 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-marca-500 to-purple-600"></div>
          <h2 ref={tituloResultado} tabIndex={-1} className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2 outline-none">
            Evaluación Finalizada<span className="sr-only">. Calificación {calificacionBase10} de 10.</span>
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8 text-lg">Aquí tienes el resumen de tu desempeño</p>
          {fueraDeTiempo && (
            <p className="max-w-xl mx-auto mb-6 flex items-start gap-2 text-left text-sm font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">schedule</span>
              <span>Tu evaluación llegó después del tiempo o de la fecha límite. Se guardó y tu docente verá que se entregó tarde.</span>
            </p>
          )}
          
          {/* RESULTADO PRINCIPAL: SOBRE 10 */}
          <div className="flex justify-center mb-6">
            <div className="bg-gray-50 dark:bg-gray-900/50 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 w-64 shadow-inner">
              <div className={`text-7xl font-black mb-2 ${calificacionBase10 >= 6.0 ? 'text-green-500' : 'text-red-500'}`}>
                {calificacionBase10}
              </div>
              <div className="text-gray-500 dark:text-gray-400 font-bold text-sm uppercase tracking-wider">Calificación Final</div>
            </div>
          </div>

          {/* MÉTRICAS COMPLEMENTARIAS (MOCKUP EXACTO) */}
          <div className="flex flex-wrap justify-center gap-4 sm:gap-6 mb-10">
            {/* Tarjeta 1: Puntos */}
            <div className="bg-white dark:bg-gray-900/50 p-5 rounded-xl border border-gray-200 dark:border-gray-700 w-40 sm:w-48 shadow-sm">
              <div className="text-3xl font-bold text-marca-800 dark:text-marca-300">{resultados.obtenido} <span className="text-xl text-gray-400">/ {resultados.total}</span></div>
              <div className="text-gray-400 font-bold text-xs uppercase tracking-wider mt-2">Puntos Netos</div>
            </div>
            
            {/* Tarjeta 2: Precisión */}
            <div className="bg-white dark:bg-gray-900/50 p-5 rounded-xl border border-gray-200 dark:border-gray-700 w-40 sm:w-48 shadow-sm">
              <div className="text-3xl font-bold text-marca-800 dark:text-marca-300">{porcentaje}%</div>
              <div className="text-gray-400 font-bold text-xs uppercase tracking-wider mt-2">Precisión</div>
            </div>

            {/* Tarjeta 3: Cronómetro */}
            <div className="bg-white dark:bg-gray-900/50 p-5 rounded-xl border border-gray-200 dark:border-gray-700 w-40 sm:w-48 shadow-sm">
              <div className="text-3xl font-bold text-marca-600 dark:text-marca-400">{formatearTiempo(tiempoSegundos)}</div>
              <div className="text-gray-400 font-bold text-xs uppercase tracking-wider mt-2">Tiempo Total</div>
            </div>
          </div>
          
          {/* QUÉ SIGUE: dónde está la retroalimentación de lo que falló */}
          <div className="max-w-xl mx-auto mb-8 text-left bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
            {!correccionVisible ? (
              <p className="flex items-start gap-2 text-gray-700 dark:text-gray-200">
                <span className="material-symbols-outlined text-marca-600 dark:text-marca-400" aria-hidden="true">visibility_off</span>
                <span>{textoSinCorreccion}</span>
              </p>
            ) : falladas.length === 0 ? (
              <p className="flex items-start gap-2 text-gray-700 dark:text-gray-200">
                <span className="material-symbols-outlined text-green-600 dark:text-green-400" aria-hidden="true">task_alt</span>
                <span>Respondiste todo correctamente. Abajo puedes repasar la retroalimentación de cada pregunta.</span>
              </p>
            ) : (
              <>
                <p className="flex items-start gap-2 text-gray-700 dark:text-gray-200">
                  <span className="material-symbols-outlined text-marca-600 dark:text-marca-400" aria-hidden="true">menu_book</span>
                  <span>
                    Fallaste {falladas.length} {falladas.length === 1 ? 'pregunta' : 'preguntas'}. Debajo de cada una verás la
                    retroalimentación y, cuando exista, el párrafo de tu material donde está la respuesta.
                  </span>
                </p>
                {erroresConSeguridad > 0 && (
                  <p className="flex items-start gap-2 mt-3 text-sm font-bold text-red-700 dark:text-red-300">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">priority_high</span>
                    <span>
                      {erroresConSeguridad === 1
                        ? 'En 1 pregunta estabas seguro y no era correcta: empieza a repasar por esa.'
                        : `En ${erroresConSeguridad} preguntas estabas seguro y no era correcta: empieza a repasar por esas.`}
                    </span>
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-start gap-3">
                <Boton
                  variante="secundario"
                  icono="arrow_downward"
                  onClick={() => irAPregunta(falladas.find((i) => seguridad[i] === true) ?? falladas[0])}
                >
                  Ver la primera que fallé
                </Boton>
                {intentoId && <BotonPracticar intentoId={intentoId} />}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            <Boton variante="secundario" tamano="xl" onClick={salirDelExamen}>
              Volver al Inicio
            </Boton>
            <Boton variante="secundario" tamano="xl" onClick={reiniciarExamen}>
              Reintentar Examen
            </Boton>
            {revisarIntento && (
              <Boton tamano="xl" icono="fact_check" onClick={revisarIntento}>
                Revisar en Mis resultados
              </Boton>
            )}
          </div>
        </div>
      )}

      {/* LISTA DE PREGUNTAS */}
      <div className={`space-y-6 ${respondiendo ? 'pb-40 sm:pb-32' : 'pb-20'}`}>
        {/* 5.11: se anuncia a dónde se movió una pregunta */}
        {modoEdicion && <p className="sr-only" aria-live="polite">{avisoOrden}</p>}
        {preguntas.map((pregunta, index) => (
          <section
            key={pregunta.id ?? pregunta._clave ?? index} // por id: al reordenar, cada tarjeta conserva su estado
            id={`pregunta-${index}`}
            tabIndex={-1}
            aria-labelledby={`enunciado-${index}`}
            onFocusCapture={() => setActual(index)}
            onPointerDown={() => setActual(index)}
            draggable={modoEdicion && agarrada === index}
            onDragStart={modoEdicion ? (e) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(index));
              setArrastrando(index);
            } : undefined}
            onDragOver={modoEdicion && arrastrando !== null ? (e) => {
              e.preventDefault();
              const caja = e.currentTarget.getBoundingClientRect();
              const despues = e.clientY > caja.top + caja.height / 2;
              if (destino?.indice !== index || destino?.despues !== despues) setDestino({ indice: index, despues });
            } : undefined}
            onDrop={modoEdicion && arrastrando !== null ? (e) => { e.preventDefault(); soltar(); } : undefined}
            onDragEnd={modoEdicion ? terminarArrastre : undefined}
            className={`relative scroll-mt-24 outline-none ${arrastrando === index ? 'opacity-50' : ''} ${respondiendo && actual === index ? 'ring-2 ring-marca-200 dark:ring-marca-900' : ''} bg-white dark:bg-gray-800 rounded-3xl p-5 sm:p-8 border ${conCorreccion ? (fraccion(pregunta, index) >= 1 ? 'border-green-200 dark:border-green-800 shadow-sm' : 'border-red-200 dark:border-red-800 shadow-sm') : respondiendo && marcadas.has(index) ? 'border-amber-300 dark:border-amber-700 shadow-sm' : 'border-gray-100 dark:border-gray-700 shadow-sm'}`}>
            
            {/* Dónde caerá la pregunta que se arrastra */}
            {destino?.indice === index && arrastrando !== null && arrastrando !== index && (
              <div aria-hidden="true" className={`absolute left-4 right-4 h-1 rounded-full bg-marca-500 ${destino.despues ? '-bottom-[14px]' : '-top-[14px]'}`} />
            )}
            <div className="flex justify-between items-start mb-6 gap-3 sm:gap-4">
              <div className="flex gap-3 sm:gap-4 w-full min-w-0">
                <div aria-hidden="true" className="w-10 h-10 shrink-0 bg-marca-100 dark:bg-marca-900/40 text-marca-700 dark:text-marca-300 rounded-full flex items-center justify-center font-bold text-lg">
                  {index + 1}
                </div>
                <div className="w-full">
                  
                  {/* EDITAR PUNTAJE O MOSTRAR PUNTAJE */}
                  {modoEdicion ? (
                    <div className="flex items-center gap-2 mb-3 bg-gray-50 dark:bg-gray-900/50 p-2 rounded-lg border border-gray-200 dark:border-gray-700 w-max">
                      <span className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-2">Valor (Puntos):</span>
                      <input 
                        type="number" 
                        min="1"
                        max="100"
                        value={pregunta.puntuacion || 1} 
                        onChange={(e) => {
                          let valor = Number(e.target.value);
                          if (valor > 100) valor = 100; // Límite máximo
                          if (valor < 1) valor = 1;     // Límite mínimo
                          actualizarPregunta(index, 'puntuacion', valor);
                        }}
                        className="w-16 p-1 text-center border border-gray-300 dark:border-gray-600 rounded font-bold text-marca-600 dark:text-marca-400 bg-white dark:bg-gray-900 outline-none focus:border-marca-500"
                      />
                    </div>
                  ) : (
                    <div className="mb-2">
                      <Insignia color="azul">
                       {pregunta.puntuacion || 1} {Number(pregunta.puntuacion || 1) === 1 ? 'Punto' : 'Puntos'}
                      </Insignia>
                      {tipoDe(pregunta) !== 'opcion_multiple' && (
                        <Insignia className="ml-2">{nombreTipo(pregunta)}</Insignia>
                      )}
                    </div>
                  )}

                  {/* TEXTO DE LA PREGUNTA */}
                  {modoEdicion ? (
                    <textarea 
                      value={pregunta.pregunta} 
                      onChange={(e) => actualizarPregunta(index, 'pregunta', e.target.value)}
                      className="w-full p-4 border border-marca-300 rounded-xl mb-4 text-lg font-bold text-gray-900 dark:text-white bg-marca-50/30 dark:bg-marca-900/20 dark:border-marca-700 outline-none focus:ring-2 focus:ring-marca-500 resize-none min-h-[100px]"
                    />
                  ) : (
                    <h3 id={`enunciado-${index}`} className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mt-1">
                      <span className="sr-only">Pregunta {index + 1} de {preguntas.length}: </span>{pregunta.pregunta}
                    </h3>
                  )}
                  {/* 6.10: lectura en voz alta (enunciado y opciones) */}
                  {conVoz && !modoEdicion && (
                    <Boton
                      variante="texto"
                      tamano="sm"
                      icono={voz.leyendo === index ? 'stop_circle' : 'volume_up'}
                      className="mt-2 -ml-2"
                      aria-pressed={voz.leyendo === index}
                      onClick={() => voz.leer(index, textoParaLeer(pregunta, index, preguntas.length, { conOpciones: !esCorta(pregunta) }))}
                    >
                      {voz.leyendo === index ? 'Detener lectura' : 'Escuchar la pregunta'}
                    </Boton>
                  )}
                </div>
              </div>

              {modoEdicion && (
                <div className="shrink-0 flex flex-col sm:flex-row items-center gap-1">
                  {moverPregunta && (
                    <>
                      <span
                        className="hidden sm:flex w-9 h-9 items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-grab active:cursor-grabbing touch-none"
                        title="Arrastra para mover la pregunta"
                        aria-hidden="true"
                        onPointerDown={() => setAgarrada(index)}
                        onPointerUp={() => setAgarrada(null)}
                      >
                        <span className="material-symbols-outlined">drag_indicator</span>
                      </span>
                      <Boton variante="sutil" icono="arrow_upward" onClick={() => mover(index, index - 1)} disabled={index === 0}
                        title="Subir" aria-label={`Subir la pregunta ${index + 1}`} />
                      <Boton variante="sutil" icono="arrow_downward" onClick={() => mover(index, index + 1)} disabled={index === preguntas.length - 1}
                        title="Bajar" aria-label={`Bajar la pregunta ${index + 1}`} />
                    </>
                  )}
                  {duplicarPregunta && (
                    <Boton variante="sutil" icono="content_copy" onClick={() => duplicarPregunta(index)}
                      title="Duplicar" aria-label={`Duplicar la pregunta ${index + 1}`} />
                  )}
                  <Boton variante="sutilPeligro" icono="delete" onClick={() => eliminarPregunta(index)} title="Eliminar pregunta" aria-label={`Eliminar la pregunta ${index + 1}`} />
                </div>
              )}
              {respondiendo && (
                <button
                  type="button"
                  onClick={() => alternarMarca(index)}
                  aria-pressed={marcadas.has(index)}
                  aria-label={`Marcar la pregunta ${index + 1} para revisar después`}
                  title="Una marca solo para ti: no cambia tu calificación"
                  className={`shrink-0 flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg border text-xs font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${marcadas.has(index)
                    ? 'bg-amber-100 dark:bg-amber-900/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                    : 'bg-transparent border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 hover:border-gray-300'}`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{marcadas.has(index) ? 'flag' : 'outlined_flag'}</span>
                  <span className="hidden sm:inline">{marcadas.has(index) ? 'Para revisar' : 'Revisar después'}</span>
                </button>
              )}
            </div>

            {/* RESPUESTA CORTA (4.2) */}
            {esCorta(pregunta) && (
              <div className="sm:pl-14">
                <RespuestaCorta
                  id={`respuesta-${index}`}
                  pregunta={pregunta}
                  modo={modoEdicion ? 'editar' : respondiendo ? 'responder' : examenTerminado ? (conCorreccion ? 'corregida' : 'sin_correccion') : 'vista'}
                  valor={respuestasUsuario[index] ?? ''}
                  onCambiar={(texto) => seleccionarOpcion(index, texto)}
                  onCambiarModelo={(texto) => actualizarPregunta(index, 'respuesta_correcta', texto)}
                  onCambiarEspacio={(espacio) => actualizarPregunta(index, 'espacio_impreso', espacio)}
                  corta={pregunta.calificacion_corta}
                  deshabilitado={entregando}
                />
              </div>
            )}

            {/* OPCIONES DE RESPUESTA */}
            {!esCorta(pregunta) && (
            <div
              className="sm:pl-14 space-y-3"
              role={modoEdicion ? undefined : 'radiogroup'}
              aria-labelledby={modoEdicion ? undefined : `enunciado-${index}`}
              onKeyDown={respondiendo ? teclasOpciones(index, pregunta.opciones.length) : undefined}
            >
              {pregunta.opciones.map((opcion, i) => {
                const esSeleccionada = respuestasUsuario[index] === opcion;
                const esCorrecta = opcion === pregunta.respuesta_correcta;
                // Foco itinerante: una sola parada de Tab por pregunta (la opción elegida o la primera).
                const hayEleccion = pregunta.opciones.includes(respuestasUsuario[index]);
                const tabulable = esSeleccionada || (!hayEleccion && i === 0);

                let clasesOpcion = "w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-3 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400 ";
                
                if (modoEdicion) {
                  clasesOpcion += esCorrecta ? "border-green-500 bg-green-50 dark:bg-green-900/20" : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300";
                } else if (examenTerminado && !conCorreccion) {
                  // Sin corrección: solo se marca lo que eligió
                  clasesOpcion += esSeleccionada ? "border-marca-500 bg-marca-50 dark:bg-marca-900/30 cursor-default" : "border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 opacity-60 cursor-default";
                } else if (examenTerminado) {
                  if (esCorrecta) clasesOpcion += "border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-bold";
                  else if (esSeleccionada && !esCorrecta) clasesOpcion += "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300";
                  else clasesOpcion += "border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 opacity-50 cursor-not-allowed";
                } else {
                  clasesOpcion += esSeleccionada ? "border-marca-500 bg-marca-50 dark:bg-marca-900/30 shadow-sm" : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50";
                }

                return (
                  <div key={i} className="relative flex items-center gap-2">
                    {modoEdicion && (
                      <input 
                        type="radio" 
                        name={`correcta-${index}`} 
                        checked={esCorrecta} 
                        onChange={() => actualizarPregunta(index, 'respuesta_correcta', opcion)}
                        className="w-5 h-5 cursor-pointer accent-green-600"
                        title="Marcar como respuesta correcta"
                      />
                    )}
                    
                    {modoEdicion ? (
                    <div className={clasesOpcion}>
                      <div className={`w-5 h-5 rounded-full border-2 flex shrink-0 items-center justify-center ${esCorrecta ? 'border-marca-600 bg-marca-600' : 'border-gray-300'}`}>
                        {esCorrecta ? <div className="w-2 h-2 bg-white rounded-full"></div> : null}
                      </div>
                      {esVerdaderoFalso(pregunta) ? (
                        <span className="text-gray-800 dark:text-gray-100">{opcion}</span>
                      ) : (
                        <input
                          type="text"
                          value={opcion}
                          aria-label={`Opción ${i + 1}`}
                          onChange={(e) => actualizarOpcion(index, i, e.target.value)}
                          className="w-full bg-transparent outline-none text-gray-800 dark:text-gray-100"
                        />
                      )}
                    </div>
                    ) : (
                    <button
                      type="button"
                      id={idOpcion(index, i)}
                      role="radio"
                      aria-checked={esSeleccionada}
                      aria-disabled={examenTerminado || undefined}
                      tabIndex={examenTerminado ? undefined : (tabulable ? 0 : -1)}
                      disabled={examenTerminado}
                      onClick={() => seleccionarOpcion(index, opcion)}
                      className={clasesOpcion}
                    >
                      {respondiendo && (
                        <span aria-hidden="true" className="hidden md:inline-flex w-6 h-6 shrink-0 items-center justify-center rounded-md border border-gray-200 dark:border-gray-600 text-xs font-bold text-gray-500 dark:text-gray-400">
                          {i + 1}
                        </span>
                      )}
                      <div className={`w-5 h-5 rounded-full border-2 flex shrink-0 items-center justify-center ${
                        conCorreccion ? (esCorrecta ? 'border-green-500 bg-green-500' : (esSeleccionada ? 'border-red-500 bg-red-500' : 'border-gray-300')) :
                        (esSeleccionada || (modoEdicion && esCorrecta) ? 'border-marca-600 bg-marca-600' : 'border-gray-300')
                      }`}>
                        {(conCorreccion && esCorrecta) || (esSeleccionada && !conCorreccion) ? <div className="w-2 h-2 bg-white rounded-full"></div> : null}
                      </div>
                      <span className="text-gray-800 dark:text-gray-100">{textoOpcion(pregunta, opcion)}</span>
                      {examenTerminado && !conCorreccion && esSeleccionada && <span className="sr-only"> (tu respuesta)</span>}
                      {conCorreccion && (esCorrecta || esSeleccionada) && (
                        <span className="sr-only">
                          {esCorrecta && esSeleccionada ? ' (tu respuesta, correcta)' : esCorrecta ? ' (respuesta correcta)' : ' (tu respuesta, incorrecta)'}
                        </span>
                      )}
                    </button>
                    )}
                  </div>
                );
              })}
            </div>
            )}

            {/* REGENERAR CON IA (docente, en edición) */}
            {modoEdicion && reemplazarPregunta && (
              <div className="mt-4 sm:pl-14">
                <RegenerarPregunta
                  examenId={examenActivo.id}
                  pregunta={pregunta}
                  reemplazar={(nueva) => reemplazarPregunta(index, nueva)}
                />
              </div>
            )}

            {/* VALORACIÓN DE LA PREGUNTA GENERADA (docente, en la vista previa) */}
            {rol === 'docente' && !modoEdicion && !examenTerminado && valorarPregunta && esGenerada(pregunta) && (
              <div className="mt-4 sm:pl-14">
                <ValoracionPregunta
                  valoracion={pregunta.valoracion}
                  valorar={(util, motivo) => valorarPregunta(index, util, motivo)}
                />
              </div>
            )}

            {/* VERSIÓN EQUIVALENTE (docente, en la vista previa; 2.6) */}
            {revisaVersiones && estadosVersiones && pregunta.id && estadosVersiones[pregunta.id]
              && (equivalentesActivas || estadosVersiones[pregunta.id] !== 'sin') && (
              <div className="mt-4 sm:pl-14">
                <VersionEquivalente
                  examenId={examenActivo.id}
                  pregunta={pregunta}
                  estado={estadosVersiones[pregunta.id]}
                  alCambiar={alCambiarVersiones}
                  notificar={notificar}
                />
              </div>
            )}

            {/* SEGURIDAD DE LA RESPUESTA (solo el estudiante; opcional) */}
            {rol === 'estudiante' && !modoEdicion && marcarSeguridad && (
              <div className="mt-4 sm:pl-14">
                {examenTerminado ? (conCorreccion &&
                  <EtiquetaSeguridad valor={seguridad[index]} acerto={fraccion(pregunta, index) >= 1} />
                ) : (
                  <SelectorSeguridad valor={seguridad[index]} onCambiar={(valor) => marcarSeguridad(index, valor)} deshabilitado={entregando} />
                )}
              </div>
            )}

            {/* RETROALIMENTACIÓN / JUSTIFICACIÓN */}
            {(modoEdicion || (examenTerminado && pregunta.justificacion_pedagogica)) && (
              <div className="mt-6 sm:pl-14">
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-5 border border-yellow-100 dark:border-yellow-800/50">
                  <h4 className="flex items-center gap-2 font-bold text-yellow-800 dark:text-yellow-300 mb-2">
                    <span className="material-symbols-outlined text-[20px]">lightbulb</span> 
                    {modoEdicion ? (esCorta(pregunta) ? 'Criterio de calificación (qué debe mencionar; lo ve el estudiante al entregar):' : 'Retroalimentación Pedagógica (la ve el estudiante al entregar):')
                      : rol === 'estudiante' ? 'Retroalimentación:' : 'Justificación de la IA:'}
                  </h4>
                  {modoEdicion ? (
                    <textarea 
                      value={pregunta.justificacion_pedagogica} 
                      onChange={(e) => actualizarPregunta(index, 'justificacion_pedagogica', e.target.value)}
                      className="w-full p-3 border border-yellow-200 rounded-lg text-sm text-yellow-900 dark:text-yellow-100 bg-white dark:bg-gray-900 dark:border-yellow-800 outline-none focus:ring-2 focus:ring-yellow-400 resize-none min-h-[80px]"
                    />
                  ) : (
                    <p className="text-sm text-yellow-900 dark:text-yellow-200 leading-relaxed">{pregunta.justificacion_pedagogica}</p>
                  )}
                </div>
              </div>
            )}

            {/* CITA AL DOCUMENTO (de qué parte del PDF salió la pregunta) */}
            {(modoEdicion || examenTerminado) && pregunta.fuente && (
              <div className="mt-4 sm:pl-14">
                <FuenteDocumento
                  fuente={pregunta.fuente}
                  fallo={examenTerminado && fraccion(pregunta, index) < 1}
                  onCambiar={modoEdicion ? (fuente) => actualizarPregunta(index, 'fuente', fuente) : undefined}
                  onQuitar={modoEdicion ? () => actualizarPregunta(index, 'fuente', null) : undefined}
                />
              </div>
            )}
          </section>
        ))}
      </div>

      {/* BOTÓN PARA AGREGAR PREGUNTA (MODO EDICIÓN) */}
      {modoEdicion && (
        <div className="mb-10 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl p-4">
          <p className="flex items-center justify-center gap-2 font-bold text-gray-500 dark:text-gray-400 mb-3">
            <span className="material-symbols-outlined" aria-hidden="true">add_circle</span> Agregar pregunta manual
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {TIPOS_PREGUNTA.map((tipo) => (
              <Boton key={tipo.valor} variante="secundario" icono={tipo.icono} onClick={() => agregarPreguntaVacia(tipo.valor)}>
                {tipo.texto}
              </Boton>
            ))}
          </div>
        </div>
      )}

      {/* BOTÓN DE ENTREGAR PARA ESTUDIANTE */}
      {modoExamenActivo && !examenTerminado && (
        <div className="fixed bottom-0 left-0 w-full bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] z-50 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {/* Progreso: cuántas lleva y salto a la primera sin responder */}
          <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-gray-600 dark:text-gray-300" aria-live="polite">
            <span>{nRespondidas} de {preguntas.length} respondidas</span>
            <EstadoGuardado estado={estadoGuardado} />
            {primeraSinResponder >= 0 && (
              <button
                type="button"
                onClick={() => irAPregunta(primeraSinResponder)}
                className="py-1.5 px-3 rounded-lg border border-marca-300 dark:border-marca-700 text-marca-700 dark:text-marca-300 hover:bg-marca-50 dark:hover:bg-marca-900/30 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400"
              >
                Ir a la pregunta {primeraSinResponder + 1}
              </button>
            )}
            {primeraSinResponder < 0 && primeraMarcada >= 0 && (
              <button
                type="button"
                onClick={() => irAPregunta(primeraMarcada)}
                className="py-1.5 px-3 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/30 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Revisar la pregunta {primeraMarcada + 1}
              </button>
            )}
          </div>
          {/* Fuera de la región aria-live: el panel no se anuncia entero */}
          <MapaPreguntas
            estados={preguntas.map((_, i) => ({ respondida: estaRespondida(respuestasUsuario[i]), marcada: marcadas.has(i) }))}
            actual={actual}
            irA={irAPregunta}
          />
          <Boton
            variante="exito"
            tamano="xl"
            destacado
            anchoCompleto
            onClick={() => intentarEntregarEvaluacion(marcadas.size)}
            cargando={entregando}
            textoCargando="Calificando..."
            className="max-w-md"
          >
            Entregar Evaluación
          </Boton>
        </div>
      )}
    </div>
  );
}

export default VistaExamen;