import React from 'react';
import EncabezadoHoja from './EncabezadoHoja';
import { puntosDePregunta } from '../../utils/calificar';
import { textoPaginas } from '../../utils/fuente';
import { letra, letraCorrecta, opcionesSinLetra } from '../../utils/exportarExamen';
import { ALTO_FILA, ANCHO, DIAMETRO, FILAS_POR_COLUMNA, MARCA, MARCA_GRANDE, MARGEN_ARRIBA, X_PRIMER_CIRCULO, disposicionHoja } from '../../utils/hojaRespuestas';
import { esCorta } from '../../utils/tipos';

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
        <li key={i} style={{ breakInside: 'avoid' }}>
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
function HojaRespuestasLegible({ geometria }) {
  const marcas = [
    { x: 0, y: 0, lado: MARCA_GRANDE },
    { x: ANCHO - MARCA, y: 0, lado: MARCA },
    { x: ANCHO - MARCA, y: geometria.alto - MARCA, lado: MARCA },
    { x: 0, y: geometria.alto - MARCA, lado: MARCA },
  ];
  const mm = (valor) => `${valor}mm`;
  return (
    <>
      <p className="text-[9.5pt] mb-[4mm]">
        Rellena por completo el círculo de la respuesta que elijas, con pluma o lápiz oscuro. Si te equivocas, borra bien.
        No escribas ni dobles la hoja dentro del recuadro.
      </p>
      <div className="relative mx-auto" style={{ width: mm(ANCHO), height: mm(geometria.alto), breakInside: 'avoid' }}>
        {marcas.map((m, i) => (
          <span key={i} className="absolute bg-black" style={{ left: mm(m.x), top: mm(m.y), width: mm(m.lado), height: mm(m.lado) }}></span>
        ))}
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
function HojaRespuestas({ examen }) {
  const preguntas = examen.preguntas_json;
  const geometria = disposicionHoja(preguntas.map((p) => (p.opciones || []).length));
  if (geometria) return <HojaRespuestasLegible geometria={geometria} />;
  const columnas = preguntas.length > 40 ? 3 : preguntas.length > 15 ? 2 : 1;
  return (
    <>
      <p className="text-[9.5pt] mb-[4mm]">Rellena por completo el círculo de la respuesta que elijas. Si te equivocas, borra bien antes de marcar otra.</p>
      <div className="text-[10pt]" style={{ columnCount: columnas, columnGap: '10mm' }}>
        {preguntas.map((p, i) => (
          <div key={i} className="flex items-center gap-[2.5mm] py-[1.6mm] border-b border-gray-200" style={{ breakInside: 'avoid' }}>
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
        <tr className="border-b-2 border-gray-900 text-left">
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
            <tr key={i} className="border-b border-gray-300 align-top" style={{ breakInside: 'avoid' }}>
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

/**
 * Lo que se imprime. secciones = { examen, respuestas, clave } (booleanos); cada sección empieza en
 * una hoja nueva con su encabezado. Solo usa colores fijos: la hoja siempre es blanca.
 */
function DocumentoExamen({ formato, examen, docente, secciones }) {
  const partes = [
    secciones.examen && { clave: 'examen', contenido: <Preguntas examen={examen} /> },
    secciones.respuestas && { clave: 'respuestas', contenido: <HojaRespuestas examen={examen} /> },
    secciones.clave && { clave: 'clave', contenido: <Clave examen={examen} /> },
  ].filter(Boolean);

  return (
    <div className="bg-white text-gray-900 font-sans">
      {partes.map((parte, i) => (
        <section key={parte.clave} style={i > 0 ? saltoDePagina : undefined}>
          <EncabezadoHoja formato={formato} examen={examen} docente={docente} variante={parte.clave} />
          {parte.contenido}
        </section>
      ))}
    </div>
  );
}

export default DocumentoExamen;
