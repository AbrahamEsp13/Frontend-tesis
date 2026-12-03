import React from 'react';
import EncabezadoHoja from './EncabezadoHoja';
import { puntosDePregunta } from '../../utils/calificar';
import { textoPaginas } from '../../utils/fuente';
import { letra, letraCorrecta, opcionesSinLetra } from '../../utils/exportarExamen';
import {
  ALTO_FILA, ANCHO, DIAMETRO, FILAS_POR_COLUMNA, LETRAS_VERSION, MARCA, MARCA_GRANDE, MARGEN_ARRIBA,
  VERSION_PASO, VERSION_X, VERSION_Y, X_PRIMER_CIRCULO, disposicionHoja,
} from '../../utils/hojaRespuestas';
import { esCorta } from '../../utils/tipos';
import { partesDocumento } from '../../utils/impresion';

// data-bloque marca lo que no se debe partir entre dos páginas; la vista previa (5.3) lo mide
// para repartir cada parte en páginas como lo hace el navegador al imprimir. data-repetir marca el
// encabezado de la tabla de la clave, que el navegador repite en cada página.

/** Renglones para escribir la respuesta corta (4.2). */
function Renglones({ cantidad = 3 }) {
  return (
    <div className="mt-[2mm] ml-[6mm] space-y-[1mm]">
      {Array.from({ length: cantidad }, (_, i) => <div key={i} className="h-[7mm] border-b border-gray-500"></div>)}
    </div>
  );
}

const textoPuntos = (p) => `${puntosDePregunta(p)} ${puntosDePregunta(p) === 1 ? 'pt' : 'pts'}`;
const saltoDePagina = { breakBefore: 'page' };

function Circulo({ children, grande = false }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full border border-gray-900 font-bold ${grande ? 'w-[6.5mm] h-[6.5mm] text-[8pt]' : 'w-[4.5mm] h-[4.5mm] text-[7pt]'}`}>
      {children}
    </span>
  );
}

/** El examen para el alumno: preguntas numeradas y opciones con letra, sin la clave. */
function Preguntas({ examen }) {
  return (
    <ol className="text-[10.5pt] space-y-[5mm]">
      {examen.preguntas_json.map((p, i) => (
        <li key={i} data-bloque style={{ breakInside: 'avoid' }}>
          <p className="font-semibold leading-snug">
            {i + 1}. {p.pregunta} <span className="font-normal text-gray-600 text-[9pt]">({textoPuntos(p)})</span>
          </p>
          {esCorta(p) ? <Renglones /> : (
            <ul className="mt-[2mm] ml-[6mm] space-y-[1.5mm]">
              {opcionesSinLetra(p).map((op, j) => (
                <li key={j} className="flex items-start gap-[2mm] leading-snug">
                  <Circulo>{letra(j)}</Circulo>
                  <span>{op}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

/**
 * Hoja de respuestas legible con foto (4.10): recuadro con cuatro marcas en las esquinas (la grande
 * arriba a la izquierda) y círculos en posiciones fijas (utils/hojaRespuestas.js = lectura_hojas.py).
 * Las letras van en gris claro para que no cuenten como marca.
 */
function HojaRespuestasLegible({ geometria, version, totalVersiones }) {
  const marcas = [
    { x: 0, y: 0, lado: MARCA_GRANDE },
    { x: ANCHO - MARCA, y: 0, lado: MARCA },
    { x: ANCHO - MARCA, y: geometria.alto - MARCA, lado: MARCA },
    { x: 0, y: geometria.alto - MARCA, lado: MARCA },
  ];
  const mm = (valor) => `${valor}mm`;
  return (
    <>
      <p data-bloque className="text-[9.5pt] mb-[4mm]">
        Rellena por completo el círculo de la respuesta que elijas, con pluma o lápiz oscuro. Si te equivocas, borra bien.
        No escribas ni dobles la hoja dentro del recuadro.
      </p>
      <div data-bloque className="relative mx-auto" style={{ width: mm(ANCHO), height: mm(geometria.alto), breakInside: 'avoid' }}>
        {marcas.map((m, i) => (
          <span key={i} className="absolute bg-black" style={{ left: mm(m.x), top: mm(m.y), width: mm(m.lado), height: mm(m.lado) }}></span>
        ))}
        {/* 2.6: la versión, ya rellena (la lee la foto); no la debe tocar el alumno */}
        {version && (
          <>
            <span className="absolute text-right font-bold text-[8.5pt] leading-none" style={{ left: mm(VERSION_X - 24), width: mm(19), top: mm(VERSION_Y - 1.5) }}>
              Versión
            </span>
            {LETRAS_VERSION.slice(0, totalVersiones).split('').map((l, j) => (
              <span key={l} className={`absolute rounded-full border border-black flex items-center justify-center text-[6.5pt] font-bold ${l === version ? 'bg-black' : ''}`}
                style={{ left: mm(VERSION_X + j * VERSION_PASO - DIAMETRO / 2), top: mm(VERSION_Y - DIAMETRO / 2), width: mm(DIAMETRO), height: mm(DIAMETRO),
                  color: l === version ? '#fff' : '#c0c0c0', boxSizing: 'border-box' }}>
                {l}
              </span>
            ))}
          </>
        )}
        {geometria.centros.map((circulos, i) => {
          // Posición del renglón (también para las cortas, que no tienen círculos)
          const x0 = Math.floor(i / FILAS_POR_COLUMNA) * geometria.anchoColumna + X_PRIMER_CIRCULO;
          const y = MARGEN_ARRIBA + (i % FILAS_POR_COLUMNA) * ALTO_FILA + ALTO_FILA / 2;
          return (
          <React.Fragment key={i}>
            <span className="absolute text-right font-bold text-[9pt] leading-none"
              style={{ left: mm(x0 - 10), width: mm(8), top: mm(y - 1.6) }}>
              {i + 1}
            </span>
            {circulos.length === 0 && (
              <span className="absolute text-[7.5pt] italic leading-none" style={{ left: mm(x0), top: mm(y - 1.4), color: '#666' }}>
                Respuesta escrita
              </span>
            )}
            {circulos.map(([x, y], j) => (
              <span key={j} className="absolute rounded-full border border-black flex items-center justify-center text-[6.5pt] font-bold"
                style={{ left: mm(x - DIAMETRO / 2), top: mm(y - DIAMETRO / 2), width: mm(DIAMETRO), height: mm(DIAMETRO), color: '#c0c0c0', boxSizing: 'border-box' }}>
                {letra(j)}
              </span>
            ))}
          </React.Fragment>
          );
        })}
      </div>
    </>
  );
}

/** Hoja de respuestas: la legible con foto si cabe; si no (muchas preguntas u opciones), una lista simple. */
function HojaRespuestas({ examen, totalVersiones }) {
  const preguntas = examen.preguntas_json;
  const geometria = disposicionHoja(preguntas.map((p) => (p.opciones || []).length));
  if (geometria) return <HojaRespuestasLegible geometria={geometria} version={examen.version} totalVersiones={totalVersiones} />;
  const columnas = preguntas.length > 40 ? 3 : preguntas.length > 15 ? 2 : 1;
  return (
    <>
      <p data-bloque className="text-[9.5pt] mb-[4mm]">Rellena por completo el círculo de la respuesta que elijas. Si te equivocas, borra bien antes de marcar otra.</p>
      {/* En columnas el orden del documento no sigue la altura: se mide como un solo bloque */}
      <div data-bloque={columnas > 1 || undefined} className="text-[10pt]" style={{ columnCount: columnas, columnGap: '10mm' }}>
        {preguntas.map((p, i) => (
          <div key={i} data-bloque={columnas === 1 || undefined} className="flex items-center gap-[2.5mm] py-[1.6mm] border-b border-gray-200" style={{ breakInside: 'avoid' }}>
            <span className="w-[8mm] text-right font-bold">{i + 1}.</span>
            {esCorta(p)
              ? <span className="text-[8pt] italic text-gray-600">Respuesta escrita</span>
              : (p.opciones || []).map((_, j) => <Circulo key={j} grande>{letra(j)}</Circulo>)}
          </div>
        ))}
      </div>
    </>
  );
}

/** Clave para el docente: respuesta, puntos, retroalimentación y página del material. */
function Clave({ examen }) {
  return (
    <table className="w-full text-[9pt] border-collapse">
      <thead>
        <tr data-bloque data-repetir className="border-b-2 border-gray-900 text-left">
          <th className="py-[1.5mm] pr-[2mm] w-[8mm]">#</th>
          <th className="py-[1.5mm] pr-[2mm] w-[45mm]">Respuesta</th>
          <th className="py-[1.5mm] pr-[2mm] w-[10mm]">Pts</th>
          <th className="py-[1.5mm] pr-[2mm]">Retroalimentación</th>
          <th className="py-[1.5mm] w-[16mm]">Material</th>
        </tr>
      </thead>
      <tbody>
        {examen.preguntas_json.map((p, i) => {
          const opciones = opcionesSinLetra(p);
          const correcta = (p.opciones || []).indexOf(p.respuesta_correcta);
          return (
            <tr key={i} data-bloque className="border-b border-gray-300 align-top" style={{ breakInside: 'avoid' }}>
              <td className="py-[1.5mm] pr-[2mm] font-bold">{i + 1}</td>
              <td className="py-[1.5mm] pr-[2mm]">
                {esCorta(p)
                  ? <><span className="font-bold">Modelo:</span> {p.respuesta_correcta}</>
                  : <><span className="font-bold">{letraCorrecta(p) || '?'})</span> {correcta >= 0 ? opciones[correcta] : p.respuesta_correcta}</>}
              </td>
              <td className="py-[1.5mm] pr-[2mm]">{puntosDePregunta(p)}</td>
              <td className="py-[1.5mm] pr-[2mm]">{p.justificacion_pedagogica}</td>
              <td className="py-[1.5mm]">{p.fuente ? textoPaginas(p.fuente) : ''}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const CONTENIDOS = {
  examen: (parte) => <Preguntas examen={parte.examen} />,
  respuestas: (parte) => <HojaRespuestas examen={parte.examen} totalVersiones={parte.totalVersiones} />,
  clave: (parte) => <Clave examen={parte.examen} />,
};

/** Una parte del documento (ver partesDocumento en utils/impresion.js): su encabezado y su contenido. */
export function SeccionDocumento({ parte, formato, docente, style }) {
  return (
    <section style={style}>
      <div data-bloque>
        <EncabezadoHoja formato={formato} examen={parte.examen} docente={docente} variante={parte.variante} />
      </div>
      {CONTENIDOS[parte.variante](parte)}
    </section>
  );
}

/**
 * Lo que se imprime. secciones = { examen, respuestas, clave } (booleanos); cada parte empieza en
 * una hoja nueva con su encabezado. Solo usa colores fijos: la hoja siempre es blanca.
 */
function DocumentoExamen({ formato, examen, docente, secciones, versiones = null }) {
  const partes = partesDocumento({ examen, secciones, versiones });
  return (
    <div className="bg-white text-gray-900 font-impresion">
      {partes.map((parte, i) => (
        <SeccionDocumento key={parte.clave} parte={parte} formato={formato} docente={docente} style={i > 0 ? saltoDePagina : undefined} />
      ))}
    </div>
  );
}

export default DocumentoExamen;
