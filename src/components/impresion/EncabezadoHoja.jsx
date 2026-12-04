import React from 'react';
import { puntosDePregunta } from '../../utils/calificar';
import { CAMPOS_ALUMNO, HOJA_BLANCA } from '../../utils/formatos';
import { disposicionHoja } from '../../utils/hojaRespuestas';

// Todo lo impreso usa colores fijos (sin variantes dark:): la hoja siempre es blanca.

const CAMPOS_HOJA_RESPUESTAS = ['nombre', 'grupo', 'numero_lista', 'fecha', 'calificacion'];

function CampoAlumno({ campo, compacto = false }) {
  if (campo.recuadro) {
    return (
      <div className="flex items-end gap-2">
        <span className="font-bold">{campo.texto}:</span>
        <span className={`inline-block border border-gray-800 rounded-sm ${compacto ? 'w-[18mm] h-[8mm]' : 'w-[22mm] h-[10mm]'}`}></span>
      </div>
    );
  }
  if (compacto) {
    // En un renglón que se reparte: el nombre se lleva la mayor parte
    return (
      <div className="flex items-end gap-2" style={{ flex: campo.ancho === 'completo' ? '3 1 70mm' : '1 1 24mm' }}>
        <span className="font-bold whitespace-nowrap">{campo.texto}:</span>
        <span className="flex-1 border-b border-gray-800 min-w-[12mm] h-[5mm]"></span>
      </div>
    );
  }
  return (
    <div className={`flex items-end gap-2 ${campo.ancho === 'completo' ? 'col-span-2' : ''}`}>
      <span className="font-bold whitespace-nowrap">{campo.texto}:</span>
      <span className="flex-1 border-b border-gray-800 min-w-[20mm] h-[5mm]"></span>
    </div>
  );
}

/**
 * Encabezado de la primera hoja según el formato del docente (o "Hoja blanca" si formato es null).
 * variante: 'examen' (todo), 'respuestas' (sin instrucciones ni firma), 'clave' y 'clave_compacta' (sin campos del alumno).
 */
function EncabezadoHoja({ formato, examen, docente, variante = 'examen' }) {
  const { datos, logo_izquierdo: logoIzquierdo, logo_derecho: logoDerecho } = formato ?? HOJA_BLANCA;
  const mostrar = datos.mostrar ?? {};
  const lineas = (datos.lineas ?? []).filter(Boolean);
  const hayEscuela = !!(datos.escuela || lineas.length || logoIzquierdo || logoDerecho);
  const total = (examen.preguntas_json ?? []).reduce((suma, p) => suma + puntosDePregunta(p), 0);

  const paraDocente = variante === 'clave' || variante === 'clave_compacta';
  // 5.13: en la hoja que se lee con foto el número de lista se rellena en círculos; no se escribe arriba
  const conCirculos = variante === 'respuestas' &&
    disposicionHoja((examen.preguntas_json ?? []).map((p) => (p.opciones || []).length)) !== null;
  const campos = paraDocente ? [] : CAMPOS_ALUMNO.filter((c) =>
    (datos.campos ?? []).includes(c.valor) && (variante === 'examen' || CAMPOS_HOJA_RESPUESTAS.includes(c.valor)) &&
    !(conCirculos && c.valor === 'numero_lista'));

  // 2.6: con versiones impresas, cada hoja dice la suya
  const titulo = [examen.nombre_examen || examen.nombre_documento, examen.version && `Versión ${examen.version}`].filter(Boolean).join(' · ');
  const subtitulo = {
    respuestas: 'Hoja de respuestas',
    clave: 'Clave de respuestas (para el docente)',
    clave_compacta: 'Clave compacta (para el docente)',
  }[variante];
  const detalles = [
    mostrar.materia && examen.materia,
    mostrar.docente && docente && `Docente: ${docente}`,
    mostrar.puntos && `Valor: ${total} ${total === 1 ? 'punto' : 'puntos'}`,
  ].filter(Boolean);

  // 5.13: en la hoja de respuestas el encabezado es compacto, para que el recuadro (que se lee con la foto)
  // quepa entero en la misma hoja aun con logos
  const compacto = variante === 'respuestas';
  const logo = compacto ? 'h-[13mm]' : 'h-[24mm]';

  return (
    <header className={`text-gray-900 ${compacto ? 'mb-[3mm]' : 'mb-[6mm]'}`}>
      {hayEscuela && (
        <div className={`grid items-center gap-[4mm] border-b-2 border-gray-900 ${compacto ? 'grid-cols-[18mm_1fr_18mm] pb-[1.5mm] mb-[2mm]' : 'grid-cols-[28mm_1fr_28mm] pb-[3mm] mb-[3mm]'}`}>
          <div className={`${logo} flex items-center justify-start`}>
            {logoIzquierdo && <img src={logoIzquierdo} alt="" className="max-h-full max-w-full object-contain" />}
          </div>
          <div className="text-center leading-tight">
            {datos.escuela && <p className="text-[13pt] font-bold uppercase">{datos.escuela}</p>}
            {lineas.map((linea) => <p key={linea} className="text-[9.5pt]">{linea}</p>)}
          </div>
          <div className={`${logo} flex items-center justify-end`}>
            {logoDerecho && <img src={logoDerecho} alt="" className="max-h-full max-w-full object-contain" />}
          </div>
        </div>
      )}

      {(mostrar.titulo || subtitulo) && (
        <p className={`font-bold text-center leading-snug ${compacto ? 'text-[12pt]' : 'text-[14pt]'}`}>
          {mostrar.titulo !== false && titulo}
          {subtitulo && (compacto
            ? <span className="text-[10pt] font-semibold">{mostrar.titulo !== false && titulo ? ' · ' : ''}{subtitulo}</span>
            : <span className="block text-[11pt] font-semibold">{subtitulo}</span>)}
        </p>
      )}
      {detalles.length > 0 && <p className="text-[9.5pt] text-center text-gray-700 mt-[1mm]">{detalles.join('   ·   ')}</p>}

      {/* En la hoja de respuestas los datos van en un renglón compacto (5.4): así el encabezado y
          el recuadro de 20 renglones caben en la misma hoja */}
      {campos.length > 0 && (variante === 'respuestas' ? (
        <div className="flex flex-wrap items-end gap-x-[5mm] gap-y-[2.5mm] mt-[2.5mm] text-[10pt]">
          {campos.map((campo) => <CampoAlumno key={campo.valor} campo={campo} compacto />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-[8mm] gap-y-[3mm] mt-[5mm] text-[10pt]">
          {campos.map((campo) => <CampoAlumno key={campo.valor} campo={campo} />)}
        </div>
      ))}

      {variante === 'examen' && datos.instrucciones && (
        <p className="mt-[4mm] text-[9.5pt] border border-gray-400 rounded-sm px-[3mm] py-[2mm] whitespace-pre-line">
          <span className="font-bold">Instrucciones: </span>{datos.instrucciones}
        </p>
      )}
    </header>
  );
}

export default EncabezadoHoja;
