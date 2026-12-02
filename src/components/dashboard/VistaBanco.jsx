import React, { useEffect, useId, useMemo, useState } from 'react';
import { obtenerBanco } from '../../api/banco';
import Modal from '../ui/Modal';
import { TIPOS_PREGUNTA, nombreTipo, esCorta } from '../../utils/tipos';
import { MOTIVOS_VALORACION } from '../../utils/valoraciones';
import {
  CALIDADES, ORDENES_BANCO, MAXIMO_PREGUNTAS, MAXIMO_HOJA,
  claveBanco, filtrarBanco, ordenarBanco, materiasDe, materiaComun,
} from '../../utils/banco';

const selector = 'p-2.5 pr-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-200 outline-none focus:border-blue-400 cursor-pointer max-w-full';
const chip = 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold';
const chipNeutro = `${chip} bg-gray-50 dark:bg-gray-700/50 border-gray-100 dark:border-gray-600 text-gray-600 dark:text-gray-300`;
const botonTexto = 'flex items-center gap-1 text-sm font-bold text-blue-600 dark:text-blue-400 bg-transparent border-none cursor-pointer p-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded disabled:opacity-40 disabled:cursor-not-allowed';
const FILTROS_INICIALES = { busqueda: '', examen: '', materia: '', tipo: '', calidad: 'sin_no_utiles' };

const nombreMotivo = (valor) => MOTIVOS_VALORACION.find((m) => m.valor === valor)?.texto;
const puntosDe = (lista) => lista.reduce((suma, p) => suma + (Number(p.puntuacion) || 1), 0);

function ChipValoracion({ valoracion }) {
  if (valoracion?.util === true) {
    return <span className={`${chip} bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300`}><span className="material-symbols-outlined text-[16px]" aria-hidden="true">thumb_up</span> Útil</span>;
  }
  if (valoracion?.util === false) {
    return (
      <span className={`${chip} bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300`}>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">thumb_down</span> No útil{valoracion.motivo ? `: ${nombreMotivo(valoracion.motivo)?.toLowerCase()}` : ''}
      </span>
    );
  }
  return <span className={chipNeutro}>Sin valorar</span>;
}

function ChipAciertos({ pregunta }) {
  if (!pregunta.respuestas) return <span className={chipNeutro}>Sin respuestas aún</span>;
  const porcentaje = Math.round(pregunta.aciertos * 100);
  const color = porcentaje < 40 ? 'text-red-700 dark:text-red-300' : porcentaje > 85 ? 'text-amber-700 dark:text-amber-300' : 'text-gray-700 dark:text-gray-200';
  return (
    <span className={`${chipNeutro} ${color}`} title={`${pregunta.respuestas} ${pregunta.respuestas === 1 ? 'respuesta' : 'respuestas'} de tus estudiantes`}>
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">bar_chart</span>
      {porcentaje}% de aciertos ({pregunta.respuestas})
    </span>
  );
}

function TarjetaPregunta({ pregunta, elegida, alternar, deshabilitada }) {
  const [abierta, setAbierta] = useState(false);
  const idCasilla = useId();
  const fuente = pregunta.fuente;
  return (
    <li className={`bg-white dark:bg-gray-800 border rounded-2xl p-5 transition-colors ${elegida ? 'border-blue-400 dark:border-blue-500 ring-1 ring-blue-300 dark:ring-blue-700' : 'border-gray-100 dark:border-gray-700'}`}>
      <div className="flex items-start gap-4">
        <input
          id={idCasilla}
          type="checkbox"
          checked={elegida}
          disabled={deshabilitada && !elegida}
          onChange={alternar}
          className="mt-1 w-5 h-5 accent-blue-600 cursor-pointer shrink-0 disabled:cursor-not-allowed"
        />
        <div className="flex-1 min-w-0">
          <label htmlFor={idCasilla} className="block font-bold text-gray-900 dark:text-white leading-snug cursor-pointer break-words">
            {pregunta.pregunta}
          </label>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className={chipNeutro}>{nombreTipo(pregunta)}</span>
            <ChipValoracion valoracion={pregunta.valoracion} />
            <ChipAciertos pregunta={pregunta} />
            {pregunta.reportes > 0 && (
              <span className={`${chip} bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300`}>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">flag</span>
                Reportada {pregunta.reportes} {pregunta.reportes === 1 ? 'vez' : 'veces'}
              </span>
            )}
            <span className={chipNeutro}>{pregunta.puntuacion} {Number(pregunta.puntuacion) === 1 ? 'punto' : 'puntos'}</span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-3 mb-0 flex flex-wrap items-center gap-x-1">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">description</span>
            {pregunta.examen.nombre}
            {pregunta.materia && <> · {pregunta.materia}</>}
            {fuente?.pagina != null && <> · pág. {fuente.pagina}{fuente.pagina_fin && fuente.pagina_fin !== fuente.pagina ? `-${fuente.pagina_fin}` : ''}</>}
            {pregunta.tambien_en?.length > 0 && (
              <span title={pregunta.tambien_en.map((e) => e.nombre).join(', ')}>
                {' '}· también en {pregunta.tambien_en.length} {pregunta.tambien_en.length === 1 ? 'examen más' : 'exámenes más'}
              </span>
            )}
          </p>

          <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta} className={`${botonTexto} mt-2 -ml-1`}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{abierta ? 'expand_less' : 'expand_more'}</span>
            {abierta ? 'Ocultar respuesta' : 'Ver respuesta'}
          </button>
          {abierta && (
            <div className="mt-3 space-y-2 text-sm">
              {esCorta(pregunta) ? (
                <p className="m-0 text-gray-700 dark:text-gray-200"><strong>Respuesta modelo:</strong> {pregunta.respuesta_correcta}</p>
              ) : (
                <ul className="m-0 p-0 list-none space-y-1">
                  {pregunta.opciones.map((opcion) => {
                    const correcta = opcion === pregunta.respuesta_correcta;
                    return (
                      <li key={opcion} className={`flex items-start gap-2 px-3 py-2 rounded-lg ${correcta ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200 font-bold' : 'text-gray-600 dark:text-gray-300'}`}>
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{correcta ? 'check_circle' : 'radio_button_unchecked'}</span>
                        <span>{opcion}{correcta && <span className="sr-only"> (correcta)</span>}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {pregunta.justificacion_pedagogica && (
                <p className="m-0 text-gray-600 dark:text-gray-300"><strong>Retroalimentación:</strong> {pregunta.justificacion_pedagogica}</p>
              )}
              {fuente?.cita && (
                <blockquote className="m-0 border-l-4 border-blue-200 dark:border-blue-800 pl-3 italic text-gray-500 dark:text-gray-400">«{fuente.cita}»</blockquote>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

/** Orden de las preguntas elegidas: subir, bajar y quitar. */
function Seleccion({ seleccion, mover, quitar }) {
  return (
    <ol className="m-0 p-0 list-none max-h-[40vh] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
      {seleccion.map((p, i) => (
        <li key={claveBanco(p)} className="flex items-center gap-2 py-2">
          <span className="w-7 text-right text-sm font-bold text-gray-400 shrink-0">{i + 1}.</span>
          <span className="flex-1 min-w-0 text-sm text-gray-800 dark:text-gray-100 truncate" title={p.pregunta}>{p.pregunta}</span>
          <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir la pregunta ${i + 1}`} className={botonTexto}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_upward</span>
          </button>
          <button type="button" onClick={() => mover(i, 1)} disabled={i === seleccion.length - 1} aria-label={`Bajar la pregunta ${i + 1}`} className={botonTexto}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_downward</span>
          </button>
          <button type="button" onClick={() => quitar(p)} aria-label={`Quitar la pregunta ${i + 1}`} className={`${botonTexto} text-red-600 dark:text-red-400`}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function DialogoCrear({ seleccion, crear, cerrar }) {
  const [nombre, setNombre] = useState('');
  const [materia, setMateria] = useState(() => materiaComun(seleccion));
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const idTitulo = useId();
  const documentos = new Set(seleccion.map((p) => p.documento).filter(Boolean)).size;

  const enviar = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    setEnviando(true);
    setError(null);
    const resultado = await crear({ nombre: nombre.trim(), materia: materia.trim(), preguntas: seleccion });
    if (resultado !== true) {
      setError(resultado);
      setEnviando(false);
    }
  };

  const campo = 'w-full p-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 dark:text-white';
  return (
    <Modal abierto ancho="md" className="rounded-3xl p-6 sm:p-8 text-left" aria-labelledby={idTitulo}>
      <form onSubmit={enviar}>
        <h3 id={idTitulo} className="text-xl font-bold text-gray-900 dark:text-white m-0 mb-2">Crear examen con el banco</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 m-0 mb-5">
          {seleccion.length} {seleccion.length === 1 ? 'pregunta' : 'preguntas'} · {puntosDe(seleccion)} puntos
          {documentos > 1 && ` · de ${documentos} documentos`}. Se guardará como borrador para que lo revises antes de publicarlo.
        </p>
        <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1" htmlFor="banco-nombre">Nombre del examen</label>
        <input id="banco-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={150} required autoFocus className={`${campo} mb-4`} placeholder="Ej. Examen final de la unidad 2" />
        <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1" htmlFor="banco-materia">Materia (opcional)</label>
        <input id="banco-materia" value={materia} onChange={(e) => setMateria(e.target.value)} maxLength={100} className={`${campo} mb-4`} />
        {seleccion.length > MAXIMO_HOJA && (
          <p className="text-sm bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 rounded-xl p-3 m-0 mb-4">
            La hoja de respuestas impresa admite hasta {MAXIMO_HOJA} preguntas: este examen podrá presentarse en línea, pero no calificarse con foto.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-bold m-0 mb-4">{error}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={cerrar} className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            Cancelar
          </button>
          <button type="submit" disabled={enviando || !nombre.trim()} className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50">
            {enviando ? 'Creando...' : 'Crear examen'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * Banco de preguntas (4.9): todas las preguntas de los exámenes del docente, con su valoración (2.7),
 * cómo le fue al grupo y sus reportes, para elegir las mejores y combinarlas en un examen nuevo.
 * `crear({ nombre, materia, preguntas })` devuelve true o el mensaje de error.
 */
function VistaBanco({ crear, irACrear }) {
  const [datos, setDatos] = useState({ preguntas: [], examenes: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [orden, setOrden] = useState('valoracion');
  const [seleccion, setSeleccion] = useState([]);
  const [verSeleccion, setVerSeleccion] = useState(false);
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    let vigente = true;
    obtenerBanco()
      .then((respuesta) => { if (vigente) setDatos(respuesta); })
      .catch((err) => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, []);

  const materias = useMemo(() => materiasDe(datos.examenes), [datos.examenes]);
  const visibles = useMemo(() => ordenarBanco(filtrarBanco(datos.preguntas, filtros), orden), [datos.preguntas, filtros, orden]);
  const elegidas = useMemo(() => new Set(seleccion.map(claveBanco)), [seleccion]);
  const lleno = seleccion.length >= MAXIMO_PREGUNTAS;

  const cambiar = (campo, valor) => setFiltros((actuales) => ({ ...actuales, [campo]: valor }));
  const hayFiltros = Object.entries(filtros).some(([campo, valor]) => valor !== FILTROS_INICIALES[campo]);

  const alternar = (pregunta) => {
    const clave = claveBanco(pregunta);
    setSeleccion((actual) => (actual.some((p) => claveBanco(p) === clave)
      ? actual.filter((p) => claveBanco(p) !== clave)
      : actual.length < MAXIMO_PREGUNTAS ? [...actual, pregunta] : actual));
  };
  const elegirVisibles = () => setSeleccion((actual) => {
    const claves = new Set(actual.map(claveBanco));
    const nuevas = visibles.filter((p) => !claves.has(claveBanco(p)));
    return [...actual, ...nuevas].slice(0, MAXIMO_PREGUNTAS);
  });
  const mover = (indice, paso) => setSeleccion((actual) => {
    const copia = [...actual];
    [copia[indice], copia[indice + paso]] = [copia[indice + paso], copia[indice]];
    return copia;
  });
  const quitar = (pregunta) => setSeleccion((actual) => actual.filter((p) => claveBanco(p) !== claveBanco(pregunta)));
  const pendientesVisibles = visibles.filter((p) => !elegidas.has(claveBanco(p))).length;

  return (
    <div className={`max-w-6xl mx-auto text-left ${seleccion.length ? 'pb-40' : ''}`}>
      {creando && <DialogoCrear seleccion={seleccion} crear={crear} cerrar={() => setCreando(false)} />}

      <div className="bg-white dark:bg-gray-800 p-6 sm:p-10 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm mb-6">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-950 dark:text-white m-0 mb-2">Banco de preguntas</h1>
        <p className="text-gray-500 dark:text-gray-400 m-0 mb-6 max-w-3xl">
          Todas las preguntas de tus exámenes, de cualquier documento. Elige las mejores (por tu valoración y por cómo le fue a tu grupo) y combínalas en un examen nuevo.
          {datos.preguntas.length > 0 && ` Tienes ${datos.preguntas.length} ${datos.preguntas.length === 1 ? 'pregunta' : 'preguntas'} en ${datos.examenes.length} ${datos.examenes.length === 1 ? 'examen' : 'exámenes'}.`}
        </p>

        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative mb-4">
          <label htmlFor="busqueda-banco" className="sr-only">Buscar preguntas</label>
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true">search</span>
          <input
            id="busqueda-banco"
            type="search"
            value={filtros.busqueda}
            onChange={(e) => cambiar('busqueda', e.target.value)}
            maxLength={100}
            placeholder="Busca por palabras de la pregunta, sus opciones, el examen o el documento"
            className="w-full pl-12 pr-4 py-4 rounded-2xl text-gray-900 dark:text-white dark:bg-gray-900/50 font-medium text-base outline-none border border-gray-200 dark:border-gray-700 focus:border-blue-300 focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/40 bg-white transition-all"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="banco-examen">Examen</label>
          <select id="banco-examen" value={filtros.examen} onChange={(e) => cambiar('examen', e.target.value)} className={selector}>
            <option value="">Todos los exámenes</option>
            {datos.examenes.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
          {materias.length > 1 && (
            <>
              <label className="sr-only" htmlFor="banco-materia-filtro">Materia</label>
              <select id="banco-materia-filtro" value={filtros.materia} onChange={(e) => cambiar('materia', e.target.value)} className={selector}>
                <option value="">Todas las materias</option>
                {materias.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </>
          )}
          <label className="sr-only" htmlFor="banco-tipo">Tipo de pregunta</label>
          <select id="banco-tipo" value={filtros.tipo} onChange={(e) => cambiar('tipo', e.target.value)} className={selector}>
            <option value="">Todos los tipos</option>
            {TIPOS_PREGUNTA.map((t) => <option key={t.valor} value={t.valor}>{t.texto}</option>)}
          </select>
          <label className="sr-only" htmlFor="banco-calidad">Valoración</label>
          <select id="banco-calidad" value={filtros.calidad} onChange={(e) => cambiar('calidad', e.target.value)} className={selector}>
            {CALIDADES.map((c) => <option key={c.valor} value={c.valor}>{c.nombre}</option>)}
          </select>
          {hayFiltros && (
            <button type="button" onClick={() => setFiltros(FILTROS_INICIALES)} className={botonTexto}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">filter_alt_off</span> Limpiar
            </button>
          )}
          <div className="flex-1" />
          <label className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
            Ordenar por
            <select value={orden} onChange={(e) => setOrden(e.target.value)} className={selector}>
              {ORDENES_BANCO.map((o) => <option key={o.valor} value={o.valor}>{o.nombre}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div aria-live="polite" aria-busy={cargando}>
        {error ? (
          <div className="bg-white dark:bg-gray-800 border border-red-100 dark:border-red-900/40 p-10 rounded-3xl text-center">
            <p className="text-red-600 dark:text-red-400 font-bold m-0" role="alert">{error}</p>
          </div>
        ) : cargando ? (
          <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 font-bold p-16 justify-center bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700">
            <span className="material-symbols-outlined animate-spin text-blue-600" aria-hidden="true">sync</span> Cargando tus preguntas...
          </div>
        ) : datos.preguntas.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-12 rounded-3xl text-center">
            <span className="material-symbols-outlined text-5xl text-gray-300 dark:text-gray-600 mb-3 block" aria-hidden="true">inventory_2</span>
            <p className="text-gray-500 dark:text-gray-400 font-medium m-0 mb-4">Todavía no tienes preguntas. Genera un examen a partir de un PDF y sus preguntas aparecerán aquí.</p>
            <button type="button" onClick={irACrear} className="py-3 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300">Crear cuestionario</button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
              <p className="m-0 text-sm text-gray-500 dark:text-gray-400">
                {visibles.length === datos.preguntas.length ? `${visibles.length} preguntas` : `${visibles.length} de ${datos.preguntas.length} preguntas`}
              </p>
              {pendientesVisibles > 0 && (
                <button type="button" onClick={elegirVisibles} disabled={lleno} className={botonTexto}>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">done_all</span>
                  Elegir {pendientesVisibles === 1 ? 'la que se muestra' : `las ${pendientesVisibles} que se muestran`}
                </button>
              )}
            </div>
            {visibles.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-12 rounded-3xl text-center">
                <span className="material-symbols-outlined text-5xl text-gray-300 dark:text-gray-600 mb-3 block" aria-hidden="true">search_off</span>
                <p className="text-gray-500 dark:text-gray-400 font-medium m-0">Ninguna pregunta coincide con la búsqueda y los filtros.</p>
              </div>
            ) : (
              <ul className="m-0 p-0 list-none space-y-3">
                {visibles.map((p) => (
                  <TarjetaPregunta key={claveBanco(p)} pregunta={p} elegida={elegidas.has(claveBanco(p))} alternar={() => alternar(p)} deshabilitada={lleno} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {/* BARRA DE LA SELECCIÓN */}
      {seleccion.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 md:left-64 z-30 p-3 sm:p-4">
          <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl p-4">
            {verSeleccion && (
              <div className="mb-3 pb-3 border-b border-gray-100 dark:border-gray-700">
                <Seleccion seleccion={seleccion} mover={mover} quitar={quitar} />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <p className="m-0 font-bold text-gray-900 dark:text-white">
                {seleccion.length} {seleccion.length === 1 ? 'pregunta elegida' : 'preguntas elegidas'}
                <span className="font-normal text-gray-500 dark:text-gray-400"> · {puntosDe(seleccion)} puntos</span>
                {lleno && <span className="block text-xs font-normal text-amber-700 dark:text-amber-300">Máximo {MAXIMO_PREGUNTAS} preguntas por examen.</span>}
              </p>
              <div className="flex-1" />
              <button type="button" onClick={() => setVerSeleccion(!verSeleccion)} aria-expanded={verSeleccion} className={botonTexto}>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{verSeleccion ? 'expand_more' : 'reorder'}</span>
                {verSeleccion ? 'Ocultar orden' : 'Ordenar'}
              </button>
              <button type="button" onClick={() => { setSeleccion([]); setVerSeleccion(false); }} className={`${botonTexto} text-gray-500 dark:text-gray-400`}>
                Vaciar
              </button>
              <button type="button" onClick={() => setCreando(true)} className="py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300 flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">note_add</span> Crear examen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VistaBanco;
