import React from 'react';
import EncabezadoHoja from './EncabezadoHoja';
import { puntosDePregunta } from '../../utils/calificar';
import { textoPaginas } from '../../utils/fuente';
import { letra, letraCorrecta, opcionesSinLetra } from '../../utils/exportarExamen';
import {
  ALTO_FILA, ANCHO, DIAMETRO, FILAS_POR_COLUMNA, FIRMA, LETRAS_VERSION, MARCA, MARCA_GRANDE, MARGEN_ARRIBA,
  NUMERO_PASO, NUMERO_X, NUMERO_Y, VERSION_PASO, VERSION_X, VERSION_Y, X_PRIMER_CIRCULO, disposicionHoja,
} from '../../utils/hojaRespuestas';
import { esCorta } from '../../utils/tipos';
import {
  CLAVE_COMPACTA, ESCALAS_LETRA, SANGRIA_OPCIONES, SEPARACION_COLUMNAS, anchoPregunta, bloquesClaveCompacta, columnasOpciones,
  disenoValido, espacioDe, partesDocumento,
} from '../../utils/impresion';

// data-bloque marca lo que no se debe partir entre dos páginas; la vista previa (5.3) lo mide
// para repartir cada parte en páginas como lo hace el navegador al imprimir. data-repetir marca el
// encabezado de la tabla de la clave, que el navegador repite en cada página.

/**
 * Espacio para escribir la respuesta corta (4.2): renglones o un recuadro libre del mismo alto (5.5).
 * `alto` es el de cada renglón según la letra (5.4).
 */
function EspacioRespuesta({ renglones = 3, recuadro = false, alto = 7 }) {
  if (recuadro) {
    const total = renglones * alto + (renglones - 1); // lo mismo que ocuparían los renglones con su separación
    return <div className="mt-[2mm] border border-gray-500 rounded-sm" style={{ marginLeft: mm(SANGRIA_OPCIONES), height: mm(total) }}></div>;
  }
  return (
    <div className="mt-[2mm] space-y-[1mm]" style={{ marginLeft: mm(SANGRIA_OPCIONES) }}>
      {Array.from({ length: renglones }, (_, i) => <div key={i} className="border-b border-gray-500" style={{ height: mm(alto) }}></div>)}
    </div>
  );
}

const mm = (valor) => `${valor}mm`;
const textoPuntos = (p) => `${puntosDePregunta(p)} ${puntosDePregunta(p) === 1 ? 'pt' : 'pts'}`;
const saltoDePagina = { breakBefore: 'page' };
const sinPartir = { breakInside: 'avoid' };

/** Círculo con letra. `diametro` en mm; la letra crece con él. */
function Circulo({ children, grande = false, diametro = grande ? 6.5 : 4.5 }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-gray-900 font-bold"
      style={{ width: mm(diametro), height: mm(diametro), fontSize: `${(diametro * 1.55).toFixed(1)}pt` }}
    >
      {children}
    </span>
  );
}

/** Una pregunta con sus opciones (en una o varias columnas, 5.4) o sus renglones. */
function Pregunta({ pregunta: p, numero, diseno, ancho }) {
  const escala = ESCALAS_LETRA[diseno.letra];
  const opciones = esCorta(p) ? [] : opcionesSinLetra(p);
  const columnas = columnasOpciones(opciones, diseno, ancho);
  return (
    <>
      <p className="font-semibold leading-snug">
        {numero}. {p.pregunta} <span className="font-normal text-gray-600 text-[0.86em]">({textoPuntos(p)})</span>
      </p>
      {esCorta(p) ? <EspacioRespuesta {...espacioDe(p)} alto={escala.renglon} /> : (
        <ul
          className="mt-[2mm] grid gap-x-[4mm] gap-y-[1.5mm]"
          style={{ marginLeft: mm(SANGRIA_OPCIONES), gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}
        >
          {opciones.map((op, j) => (
            <li key={j} className="flex items-start gap-[2mm] leading-snug">
              <Circulo diametro={escala.circulo}>{letra(j)}</Circulo>
              <span>{op}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * El examen para el alumno: preguntas numeradas y opciones con letra, sin la clave.
 * Con dos columnas (5.4) van en filas de dos (1 y 2, 3 y 4...): cada fila es un bloque que no se
 * parte, así la vista previa reparte las páginas igual que el navegador.
 */
function Preguntas({ examen, diseno: guardado }) {
  const diseno = disenoValido(guardado);
  const escala = ESCALAS_LETRA[diseno.letra];
  const ancho = anchoPregunta(diseno);
  const preguntas = examen.preguntas_json;
  const separacion = (i) => ({ marginTop: i ? mm(escala.separacion) : 0 });

  if (diseno.columnas === 2) {
    const filas = Array.from({ length: Math.ceil(preguntas.length / 2) }, (_, k) => preguntas.slice(k * 2, k * 2 + 2));
    return (
      <div style={{ fontSize: `${escala.pt}pt` }}>
        {filas.map((fila, k) => (
          <div key={k} data-bloque className="grid grid-cols-2" style={{ ...sinPartir, ...separacion(k), columnGap: mm(SEPARACION_COLUMNAS) }}>
            {fila.map((p, j) => (
              <div key={j} className="min-w-0">
                <Pregunta pregunta={p} numero={k * 2 + j + 1} diseno={diseno} ancho={ancho} />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <ol style={{ fontSize: `${escala.pt}pt` }}>
      {preguntas.map((p, i) => (
        <li key={i} data-bloque style={{ ...sinPartir, ...separacion(i) }}>
          <Pregunta pregunta={p} numero={i + 1} diseno={diseno} ancho={ancho} />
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
      <p data-bloque className="text-[9pt] leading-snug mb-[3mm]">
        Rellena tu <strong>número de lista</strong> (decenas y unidades: el 7 es 0 y 7) y el círculo de cada respuesta, por completo
        y con pluma o lápiz oscuro. Si te equivocas, borra bien. No escribas ni dobles la hoja dentro del recuadro.
      </p>
      <div data-bloque className="relative mx-auto" style={{ width: mm(ANCHO), height: mm(geometria.alto), breakInside: 'avoid' }}>
        {marcas.map((m, i) => (
          <span key={i} className="absolute bg-black" style={{ left: mm(m.x), top: mm(m.y), width: mm(m.lado), height: mm(m.lado) }}></span>
        ))}
        {/* 5.13: firma de esta disposición (el lector distingue las hojas impresas antes) */}
        <span className="absolute bg-black" style={{ left: mm(FIRMA[0]), top: mm(FIRMA[1]), width: mm(FIRMA[2] - FIRMA[0]), height: mm(FIRMA[3] - FIRMA[1]) }}></span>
        {/* 5.13: número de lista, que rellena el alumno (la foto lo reconoce) */}
        {NUMERO_Y.map((y, k) => (
          <React.Fragment key={y}>
            <span className="absolute text-right font-bold text-[8pt] leading-none" style={{ left: mm(NUMERO_X - 26), width: mm(21), top: mm(y - 1.4) }}>
              {k === 0 ? 'Decenas' : 'Unidades'}
            </span>
            {Array.from({ length: 10 }, (_, d) => (
              <span key={d} className="absolute rounded-full border border-black flex items-center justify-center text-[6.5pt] font-bold"
                style={{ left: mm(NUMERO_X + d * NUMERO_PASO - DIAMETRO / 2), top: mm(y - DIAMETRO / 2), width: mm(DIAMETRO), height: mm(DIAMETRO),
                  color: '#c0c0c0', boxSizing: 'border-box' }}>
                {d}
              </span>
            ))}
          </React.Fragment>
        ))}
        <span className="absolute text-[7.5pt] leading-none whitespace-nowrap" style={{ left: mm(NUMERO_X + 10 * NUMERO_PASO - 1.5), top: mm(NUMERO_Y[1] - 1.3) }}>
          Número de lista
        </span>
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

/**
 * Clave compacta (5.6): la letra correcta de cada pregunta en cada versión, en bloques lado a lado,
 * para calificar a mano rápido. Las respuestas cortas dicen "Abierta" (se califican con la clave completa).
 */
function ClaveCompacta({ versiones }) {
  const total = Math.max(...versiones.map((v) => v.preguntas_json.length));
  const bloques = bloquesClaveCompacta(total, versiones.length);
  const varias = versiones.length > 1;
  const celda = (p) => {
    if (!p) return '';
    if (esCorta(p)) return <span className="italic font-normal text-[7.5pt] text-gray-600">Abierta</span>;
    return letraCorrecta(p) || '?';
  };
  const { anchoNumero, anchoVersion, separacion } = CLAVE_COMPACTA;
  return (
    <>
      <p data-bloque className="text-[9pt] mb-[4mm]">
        {varias
          ? 'Respuesta correcta de cada pregunta en cada versión. La versión de cada alumno está marcada en su hoja de respuestas.'
          : 'Respuesta correcta de cada pregunta.'}
        {' '}Las respuestas abiertas se califican con la clave completa.
      </p>
      <div data-bloque className="flex flex-wrap items-start" style={{ gap: `4mm ${mm(separacion)}`, ...sinPartir }}>
        {bloques.map(([desde, hasta]) => (
          <table key={desde} className="border-collapse text-[10pt] text-center" style={{ tableLayout: 'fixed', width: mm(anchoNumero + versiones.length * anchoVersion) }}>
            <colgroup>
              <col style={{ width: mm(anchoNumero) }} />
              {versiones.map((v) => <col key={v.version ?? 'unica'} style={{ width: mm(anchoVersion) }} />)}
            </colgroup>
            <thead>
              <tr className="border-b-2 border-gray-900 text-[8.5pt]">
                <th className="py-[1mm] text-right pr-[2mm]">#</th>
                {versiones.map((v) => <th key={v.version ?? 'unica'} className="py-[1mm]">{varias ? v.version : 'Resp.'}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: hasta - desde }, (_, k) => desde + k).map((i) => (
                <tr key={i} className={`border-b ${i % 5 === 4 ? 'border-gray-500' : 'border-gray-300'}`} style={{ height: mm(6) }}>
                  <td className="text-right pr-[2mm] text-[9pt] text-gray-600">{i + 1}</td>
                  {versiones.map((v) => <td key={v.version ?? 'unica'} className="font-bold">{celda(v.preguntas_json[i])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </>
  );
}

const CONTENIDOS = {
  examen: (parte, diseno) => <Preguntas examen={parte.examen} diseno={diseno} />,
  respuestas: (parte) => <HojaRespuestas examen={parte.examen} totalVersiones={parte.totalVersiones} />,
  clave: (parte) => <Clave examen={parte.examen} />,
  clave_compacta: (parte) => <ClaveCompacta versiones={parte.versiones} />,
};

/** Una parte del documento (ver partesDocumento en utils/impresion.js): su encabezado y su contenido. */
export function SeccionDocumento({ parte, formato, docente, diseno, style }) {
  return (
    <section style={style}>
      <div data-bloque>
        <EncabezadoHoja formato={formato} examen={parte.examen} docente={docente} variante={parte.variante} />
      </div>
      {CONTENIDOS[parte.variante](parte, diseno)}
    </section>
  );
}

/**
 * Lo que se imprime. secciones = { examen, respuestas, clave } (booleanos); cada parte empieza en
 * una hoja nueva con su encabezado. Solo usa colores fijos: la hoja siempre es blanca.
 * diseno (5.4): letra y columnas del examen; ver DISENO_PREDETERMINADO en utils/impresion.js.
 */
function DocumentoExamen({ formato, examen, docente, secciones, versiones = null, diseno }) {
  const partes = partesDocumento({ examen, secciones, versiones });
  return (
    <div className="bg-white text-gray-900 font-impresion">
      {partes.map((parte, i) => (
        <SeccionDocumento key={parte.clave} parte={parte} formato={formato} docente={docente} diseno={diseno} style={i > 0 ? saltoDePagina : undefined} />
      ))}
    </div>
  );
}

export default DocumentoExamen;
