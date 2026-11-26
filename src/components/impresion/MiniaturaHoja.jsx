import React from 'react';
import EncabezadoHoja from './EncabezadoHoja';

const ANCHO_HOJA_MM = 188; // ancho útil de una hoja carta con márgenes de 14 mm

/**
 * La parte de arriba de la hoja, a escala, para elegir o revisar un formato.
 * `ancho` en px; `alto` recorta la vista (null = completa).
 */
function MiniaturaHoja({ formato, examen, docente, ancho = 200, alto = 120, children }) {
  const escala = ancho / ((ANCHO_HOJA_MM + 12) * 3.7795); // hoja + 6 mm de margen por lado, en px
  return (
    <div className="relative overflow-hidden bg-white border border-gray-200 rounded-md shadow-sm" style={{ width: ancho, height: alto ?? undefined }} aria-hidden="true">
      <div className="absolute top-0 left-0 p-[6mm] box-content" style={{ width: `${ANCHO_HOJA_MM}mm`, transform: `scale(${escala})`, transformOrigin: 'top left' }}>
        <EncabezadoHoja formato={formato} examen={examen} docente={docente} />
        {children}
      </div>
    </div>
  );
}

export default MiniaturaHoja;
