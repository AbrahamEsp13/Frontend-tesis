import React, { useEffect, useRef, useState } from 'react';
import { listarComunidad } from '../../api/cuestionarios';
import { PromedioEstrellas } from '../ui/Estrellas';
import VistaPreviaComunidad from './VistaPreviaComunidad';
import { COMPLEJIDADES, buscarComplejidad } from '../../utils/complejidad';
import { NIVELES_EDUCATIVOS, ORDENES_COMUNIDAD, nombreNivel, textoCopias } from '../../utils/comunidad';
import { TIPOS_PREGUNTA } from '../../utils/tipos';

const FILTROS_VACIOS = { materia: '', nivel: '', complejidad: '' };
const ESPERA_BUSQUEDA_MS = 300;

const selector = 'p-2.5 pr-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-200 outline-none focus:border-blue-400 cursor-pointer';
const chip = 'flex items-center gap-1 bg-gray-50 dark:bg-gray-700/50 px-2.5 py-1 rounded-lg border border-gray-100 dark:border-gray-600 text-xs font-bold text-gray-600 dark:text-gray-300';

/** Comunidad (4.4): exámenes que otros docentes compartieron, para revisarlos, valorarlos y clonarlos. */
function VistaComunidad({ clonarCuestionario }) {
  const [busqueda, setBusqueda] = useState('');
  const [termino, setTermino] = useState(''); // la búsqueda ya enviada (después de la espera)
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [orden, setOrden] = useState('recientes');
  const [resultado, setResultado] = useState({ data: [], materias: [], total: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [abierta, setAbierta] = useState(null); // tarjeta en vista previa
  const peticion = useRef(0); // descarta respuestas de búsquedas anteriores

  // Espera a que termine de escribir antes de buscar
  useEffect(() => {
    const espera = setTimeout(() => setTermino(busqueda.trim()), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(espera);
  }, [busqueda]);

  useEffect(() => {
    const numero = ++peticion.current;
    listarComunidad({ q: termino, ...filtros, orden })
      .then((datos) => {
        if (numero !== peticion.current) return;
        setResultado(datos);
        setError(null);
      })
      .catch((err) => { if (numero === peticion.current) setError(err.message); })
      .finally(() => { if (numero === peticion.current) setCargando(false); });
  }, [termino, filtros, orden]);

  const cambiarFiltro = (campo, valor) => {
    setCargando(true);
    setFiltros((actuales) => ({ ...actuales, [campo]: valor }));
  };

  const hayFiltros = termino || Object.values(filtros).some(Boolean);
  const limpiar = () => {
    setBusqueda('');
    setTermino('');
    setFiltros(FILTROS_VACIOS);
  };

  const actualizarValoracion = (id, valoracion) => {
    setResultado((actual) => ({ ...actual, data: actual.data.map((t) => (t.id === id ? { ...t, valoracion } : t)) }));
  };

  return (
    <div className="max-w-6xl mx-auto text-left">
      {abierta && (
        <VistaPreviaComunidad tarjeta={abierta} cerrar={() => setAbierta(null)} clonar={clonarCuestionario} alValorar={actualizarValoracion} />
      )}

      {/* CABECERA Y BÚSQUEDA */}
      <div className="bg-white dark:bg-gray-800 p-6 sm:p-10 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm mb-6">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-950 dark:text-white m-0 mb-2">Comunidad docente</h1>
        <p className="text-gray-500 dark:text-gray-400 m-0 mb-6">
          Exámenes que otros docentes compartieron. Revisa sus preguntas, valóralos y guarda una copia para adaptarla a tu clase.
          {resultado.total > 0 && ` Hay ${resultado.total} ${resultado.total === 1 ? 'examen compartido' : 'exámenes compartidos'}.`}
        </p>

        <form role="search" onSubmit={(e) => { e.preventDefault(); setTermino(busqueda.trim()); }} className="relative mb-4">
          <label htmlFor="busqueda-comunidad" className="sr-only">Buscar en la Comunidad</label>
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true">search</span>
          <input
            id="busqueda-comunidad"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            maxLength={100}
            placeholder="Busca por tema, materia, documento o autor"
            className="w-full pl-12 pr-4 py-4 rounded-2xl text-gray-900 dark:text-white dark:bg-gray-900/50 font-medium text-base outline-none border border-gray-200 dark:border-gray-700 focus:border-blue-300 focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/40 bg-white transition-all"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="filtro-materia">Materia</label>
          <select id="filtro-materia" value={filtros.materia} onChange={(e) => cambiarFiltro('materia', e.target.value)} className={selector}>
            <option value="">Todas las materias</option>
            {resultado.materias.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <label className="sr-only" htmlFor="filtro-nivel">Nivel educativo</label>
          <select id="filtro-nivel" value={filtros.nivel} onChange={(e) => cambiarFiltro('nivel', e.target.value)} className={selector}>
            <option value="">Todos los niveles</option>
            {NIVELES_EDUCATIVOS.map((n) => <option key={n.valor} value={n.valor}>{n.nombre}</option>)}
          </select>
          <label className="sr-only" htmlFor="filtro-complejidad">Complejidad</label>
          <select id="filtro-complejidad" value={filtros.complejidad} onChange={(e) => cambiarFiltro('complejidad', e.target.value)} className={selector}>
            <option value="">Cualquier complejidad</option>
            {COMPLEJIDADES.map((c) => <option key={c.valor} value={c.valor}>{c.nombre}</option>)}
          </select>
          {hayFiltros && (
            <button type="button" onClick={limpiar} className="flex items-center gap-1 text-sm font-bold text-blue-600 dark:text-blue-400 bg-transparent border-none cursor-pointer p-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">filter_alt_off</span> Limpiar
            </button>
          )}
          <div className="flex-1" />
          <label className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
            Ordenar por
            <select value={orden} onChange={(e) => { setCargando(true); setOrden(e.target.value); }} className={selector}>
              {ORDENES_COMUNIDAD.map((o) => <option key={o.valor} value={o.valor}>{o.nombre}</option>)}
            </select>
          </label>
        </div>
      </div>

      {/* RESULTADOS */}
      <div aria-live="polite" aria-busy={cargando}>
        {error ? (
          <div className="bg-white dark:bg-gray-800 border border-red-100 dark:border-red-900/40 p-10 rounded-3xl text-center">
            <p className="text-red-600 dark:text-red-400 font-bold m-0" role="alert">{error}</p>
          </div>
        ) : cargando && resultado.data.length === 0 ? (
          <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 font-bold p-16 justify-center bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700">
            <span className="material-symbols-outlined animate-spin text-blue-600" aria-hidden="true">sync</span> Cargando la Comunidad...
          </div>
        ) : resultado.data.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-12 rounded-3xl text-center">
            <span className="material-symbols-outlined text-5xl text-gray-300 dark:text-gray-600 mb-3 block" aria-hidden="true">{hayFiltros ? 'search_off' : 'groups'}</span>
            <p className="text-gray-500 dark:text-gray-400 font-medium m-0">
              {hayFiltros
                ? 'Ningún examen coincide con la búsqueda y los filtros.'
                : 'Todavía nadie ha compartido exámenes. Comparte uno desde tu Historial con "Compartir a Comunidad".'}
            </p>
          </div>
        ) : (
          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-opacity ${cargando ? 'opacity-60' : ''}`}>
            {resultado.data.map((t) => <Tarjeta key={t.id} tarjeta={t} abrir={() => setAbierta(t)} clonar={() => clonarCuestionario(t)} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function Tarjeta({ tarjeta, abrir, clonar }) {
  const complejidad = buscarComplejidad(tarjeta.complejidad);
  const nivel = nombreNivel(tarjeta.nivel_educativo);
  const tipos = TIPOS_PREGUNTA.filter((tipo) => tarjeta.tipos?.[tipo.valor]);

  return (
    <article className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider">
          {tarjeta.materia || 'General'}
        </span>
        {nivel && <span className={chip}>{nivel}</span>}
        {complejidad && (
          <span className={chip} title={complejidad.descripcion}>
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{complejidad.icono}</span> {complejidad.nombre}
          </span>
        )}
        {tarjeta.es_propio && <span className="text-xs font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-900/30 px-2.5 py-1 rounded-lg">Tuyo</span>}
      </div>

      <h3 className="text-xl font-bold text-gray-900 dark:text-white leading-tight m-0 mb-2 line-clamp-2">{tarjeta.nombre_examen}</h3>
      <p className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 m-0 mb-3">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person</span> {tarjeta.autor}
      </p>
      {tarjeta.descripcion && <p className="text-sm text-gray-600 dark:text-gray-300 m-0 mb-3 line-clamp-3">{tarjeta.descripcion}</p>}

      <div className="mb-4">
        <PromedioEstrellas promedio={tarjeta.valoracion.promedio} total={tarjeta.valoracion.total} />
      </div>

      <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-gray-400 mb-4">
        <span className="flex items-center gap-1.5" title={tipos.map((tipo) => `${tarjeta.tipos[tipo.valor]} de ${tipo.texto.toLowerCase()}`).join(', ')}>
          <span className="material-symbols-outlined text-[18px] text-gray-400" aria-hidden="true">format_list_numbered</span>
          {tarjeta.num_preguntas} preguntas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[18px] text-gray-400" aria-hidden="true">content_copy</span>
          {textoCopias(tarjeta.veces_clonado)}
        </span>
        {tipos.length > 1 && (
          <span className="flex items-center gap-1" aria-label={`Tipos: ${tipos.map((tipo) => tipo.texto).join(', ')}`}>
            {tipos.map((tipo) => <span key={tipo.valor} className="material-symbols-outlined text-[18px] text-gray-400" title={tipo.texto} aria-hidden="true">{tipo.icono}</span>)}
          </span>
        )}
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={abrir} className="flex-1 py-3 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400 text-sm">
          <span className="material-symbols-outlined text-[19px]" aria-hidden="true">visibility</span> Ver preguntas
        </button>
        <button type="button" onClick={clonar} className="flex-1 py-3 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400 text-sm">
          <span className="material-symbols-outlined text-[19px]" aria-hidden="true">content_copy</span> Guardar copia
        </button>
      </div>
    </article>
  );
}

export default VistaComunidad;
