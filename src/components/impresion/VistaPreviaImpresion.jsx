import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SeccionDocumento } from './DocumentoExamen';
import Boton from '../ui/Boton';
import {
  MARGENES, PX_POR_MM, areaUtil, nombreParte, paginar, papelDe, partesDocumento, textosMargen,
} from '../../utils/impresion';

const mm = (valor) => `${valor}mm`;
// Lo mismo que ponen las reglas @page de ZonaImpresion en los márgenes
const ESTILO_MARGEN = { fontFamily: 'sans-serif', fontSize: '8pt', color: '#555', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };

/**
 * Dibuja una parte fuera de la vista con el ancho real de la hoja y mide sus bloques (data-bloque).
 * Vuelve a medir si cambia de alto (p. ej. cuando termina de cargar el logo del formato).
 */
function MedirParte({ parte, formato, docente, anchoMm, alMedir }) {
  const ref = useRef(null);
  const alMedirRef = useRef(alMedir);
  useEffect(() => { alMedirRef.current = alMedir; });

  useLayoutEffect(() => {
    const seccion = ref.current?.firstElementChild;
    if (!seccion) return undefined;
    const medir = () => {
      const origen = seccion.getBoundingClientRect().top;
      const bloques = [...seccion.querySelectorAll('[data-bloque]')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { arriba: r.top - origen, abajo: r.bottom - origen };
        })
        .sort((a, b) => a.arriba - b.arriba);
      const encabezado = seccion.querySelector('[data-repetir]')?.getBoundingClientRect();
      const repetir = encabezado ? { arriba: encabezado.top - origen, abajo: encabezado.bottom - origen } : null;
      alMedirRef.current(parte.clave, { bloques, altoTotal: seccion.getBoundingClientRect().height, repetir });
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(seccion);
    return () => observador.disconnect();
  }, [parte.clave]);

  return (
    <div ref={ref} className="bg-white text-gray-900 font-impresion" style={{ width: mm(anchoMm) }}>
      <SeccionDocumento parte={parte} formato={formato} docente={docente} />
    </div>
  );
}

/** Un pedazo de la parte: la ventana [desde, hasta] en px. */
function Ventana({ parte, desde, hasta, formato, docente }) {
  return (
    <div className="overflow-hidden" style={{ height: hasta - desde }}>
      <div style={{ transform: `translateY(${-desde}px)` }}>
        <SeccionDocumento parte={parte} formato={formato} docente={docente} />
      </div>
    </div>
  );
}

/** Una hoja a escala: el pedazo de la parte que le toca y los textos de los márgenes. */
function Pagina({ pagina, numero, total, papel, area, escala, margen, formato, docente }) {
  const { parte, repetir } = pagina;
  const anchoPx = papel.ancho * PX_POR_MM;
  const altoPx = papel.alto * PX_POR_MM;
  return (
    <div
      id={`pagina-${numero}`}
      role="group"
      aria-label={`Página ${numero} de ${total}`}
      className="relative bg-white shadow-xl shrink-0 overflow-hidden scroll-mt-4"
      style={{ width: anchoPx * escala, height: altoPx * escala, contentVisibility: 'auto', containIntrinsicSize: `${anchoPx * escala}px ${altoPx * escala}px` }}
    >
      <div className="absolute top-0 left-0" style={{ width: mm(papel.ancho), height: mm(papel.alto), transform: `scale(${escala})`, transformOrigin: 'top left' }}>
        {numero > 1 && margen.compacto && (
          <div className="absolute" style={{ ...ESTILO_MARGEN, left: mm(MARGENES.izquierda), right: mm(MARGENES.derecha), top: mm(MARGENES.arriba / 2 - 1.5) }}>
            {margen.compacto}
          </div>
        )}
        <div className="absolute" style={{ ...ESTILO_MARGEN, left: mm(MARGENES.izquierda), right: mm(MARGENES.derecha + 30), bottom: mm(MARGENES.abajo / 2 - 1.5) }}>
          {margen.pie}
        </div>
        <div className="absolute text-right" style={{ ...ESTILO_MARGEN, right: mm(MARGENES.derecha), bottom: mm(MARGENES.abajo / 2 - 1.5) }}>
          Página {numero} de {total}
        </div>
        <div
          className="absolute bg-white text-gray-900 font-impresion"
          style={{ left: mm(MARGENES.izquierda), top: mm(MARGENES.arriba), width: mm(area.ancho) }}
        >
          {pagina.repite && <Ventana parte={parte} desde={repetir.arriba} hasta={repetir.abajo} formato={formato} docente={docente} />}
          <Ventana parte={parte} desde={pagina.desde} hasta={pagina.hasta} formato={formato} docente={docente} />
        </div>
      </div>
    </div>
  );
}

/**
 * Vista previa de impresión (5.3): todas las hojas tal como saldrán, con número de página,
 * antes de abrir el diálogo del navegador. Reparte cada parte en páginas con las mismas reglas
 * que la impresión (utils/impresion.js); el navegador puede mover algún salto por unos milímetros.
 * trabajo = { formato, examen, docente, secciones, tamano, versiones } (el de ZonaImpresion).
 */
function VistaPreviaImpresion({ trabajo, imprimiendo, alImprimir, alCerrar }) {
  const id = useId();
  const { formato, examen, docente, secciones, tamano, versiones } = trabajo;
  const partes = useMemo(() => partesDocumento({ examen, secciones, versiones }), [examen, secciones, versiones]);
  const papel = papelDe(tamano);
  const area = areaUtil(tamano);
  const margen = textosMargen({ formato, examen });

  const [medidas, setMedidas] = useState({});
  const alMedir = (clave, medida) => setMedidas((m) => ({ ...m, [clave]: medida }));

  // Escala para que la hoja quepa a lo ancho de la zona de páginas
  const zona = useRef(null);
  const [anchoZona, setAnchoZona] = useState(0);
  useLayoutEffect(() => {
    const observador = new ResizeObserver(() => setAnchoZona(zona.current?.clientWidth ?? 0));
    if (zona.current) observador.observe(zona.current);
    return () => observador.disconnect();
  }, []);
  const escala = Math.min(1.1, Math.max(0.2, (anchoZona - 32) / (papel.ancho * PX_POR_MM)));

  const listo = partes.every((p) => medidas[p.clave]);
  const altoPagina = area.alto * PX_POR_MM;
  const paginas = listo
    ? partes.flatMap((parte) => paginar({ ...medidas[parte.clave], altoPagina })
      .map((ventana) => ({ ...ventana, parte, repetir: medidas[parte.clave].repetir })))
    : [];
  const indice = partes.map((parte) => {
    const numeros = paginas.flatMap((p, i) => (p.parte === parte ? [i + 1] : []));
    return { parte, desde: numeros[0], hasta: numeros[numeros.length - 1] };
  });

  const botonImprimir = useRef(null);
  useEffect(() => { botonImprimir.current?.focus(); }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex flex-col bg-gray-800 dark:bg-gray-950"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-titulo`}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); alCerrar(); } }}
    >
      {/* Partes medidas fuera de la vista */}
      <div className="absolute top-0 left-[-10000px] invisible" aria-hidden="true">
        {partes.map((parte) => (
          <MedirParte key={parte.clave} parte={parte} formato={formato} docente={docente} anchoMm={area.ancho} alMedir={alMedir} />
        ))}
      </div>

      <header className="flex flex-wrap items-center gap-3 px-4 sm:px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="flex-1 min-w-[12rem]">
          <h2 id={`${id}-titulo`} className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-marca-500" aria-hidden="true">preview</span> Vista previa de impresión
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
            {listo
              ? `${paginas.length} ${paginas.length === 1 ? 'página' : 'páginas'} en hoja ${tamano === 'oficio' ? 'oficio' : 'carta'}. El navegador puede mover algún salto de página por unos milímetros.`
              : 'Acomodando las hojas...'}
          </p>
        </div>
        <Boton variante="secundario" icono="arrow_back" onClick={alCerrar}>Volver a las opciones</Boton>
        <Boton ref={botonImprimir} icono="print" onClick={alImprimir} disabled={!listo} cargando={imprimiendo} textoCargando="Abriendo...">
          Imprimir / PDF
        </Boton>
      </header>

      <div className="flex-1 min-h-0 flex">
        {/* Índice de partes */}
        <nav className="hidden md:block w-64 shrink-0 overflow-y-auto p-4 bg-white/95 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800" aria-label="Partes del documento">
          <ol className="space-y-1">
            {indice.map(({ parte, desde, hasta }) => (
              <li key={parte.clave}>
                <a
                  href={`#pagina-${desde}`}
                  onClick={(e) => { e.preventDefault(); document.getElementById(`pagina-${desde}`)?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="block px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 outline-none focus-visible:ring-2 focus-visible:ring-marca-400"
                >
                  <span className="block font-bold">{nombreParte(parte)}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">
                    {desde == null ? '...' : desde === hasta ? `Página ${desde}` : `Páginas ${desde} a ${hasta}`}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* Hojas */}
        <div ref={zona} className="flex-1 min-w-0 overflow-y-auto">
          {!listo ? (
            <div className="h-full flex items-center justify-center gap-3 text-gray-200 font-bold">
              <span className="material-symbols-outlined animate-spin" aria-hidden="true">progress_activity</span> Acomodando las hojas...
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6 py-6">
              {paginas.map((pagina, i) => (
                <Pagina
                  key={`${pagina.parte.clave}-${pagina.desde}`}
                  pagina={pagina}
                  numero={i + 1}
                  total={paginas.length}
                  papel={papel}
                  area={area}
                  escala={escala}
                  margen={margen}
                  formato={formato}
                  docente={docente}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default VistaPreviaImpresion;
