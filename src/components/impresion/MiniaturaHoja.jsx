import React, { useEffect, useRef, useState } from 'react';
import EncabezadoHoja from './EncabezadoHoja';

const ANCHO_HOJA_MM = 188; // ancho útil de una hoja carta con márgenes de 14 mm
const PX_POR_MM = 3.7795;
const ANCHO_HOJA_PX = (ANCHO_HOJA_MM + 12) * PX_POR_MM; // hoja + 6 mm de margen por lado

/**
 * La parte de arriba de la hoja, a escala, para elegir o revisar un formato.
 * `ancho` en px, o null para ocupar todo el ancho disponible (se ajusta al cambiar el tamaño).
 * `alto` en px recorta la vista; null la muestra completa (se mide el contenido escalado).
 */
function MiniaturaHoja({ formato, examen, docente, ancho = 200, alto = 120, className = '', children }) {
  const caja = useRef(null);
  const hoja = useRef(null);
  const [anchoMedido, setAnchoMedido] = useState(null);
  const [altoHoja, setAltoHoja] = useState(0); // alto de la hoja sin escalar (px)

  useEffect(() => {
    const observador = new ResizeObserver(() => {
      if (ancho == null && caja.current) setAnchoMedido(caja.current.clientWidth);
      if (hoja.current) setAltoHoja(hoja.current.offsetHeight);
    });
    if (caja.current) observador.observe(caja.current);
    if (hoja.current) observador.observe(hoja.current);
    return () => observador.disconnect();
  }, [ancho]);

  const anchoFinal = ancho ?? anchoMedido ?? 0;
  const escala = anchoFinal / ANCHO_HOJA_PX;
  const altoFinal = alto ?? Math.ceil(altoHoja * escala);

  return (
    <div
      ref={caja}
      className={`relative overflow-hidden bg-white border border-gray-200 rounded-md shadow-sm ${ancho == null ? 'w-full' : ''} ${className}`}
      style={{ width: ancho ?? undefined, height: altoFinal || undefined, minHeight: alto == null && !altoFinal ? 120 : undefined }}
      aria-hidden="true"
    >
      <div
        ref={hoja}
        className="absolute top-0 left-0 p-[6mm] box-content"
        style={{ width: `${ANCHO_HOJA_MM}mm`, transform: `scale(${escala})`, transformOrigin: 'top left', visibility: anchoFinal ? 'visible' : 'hidden' }}
      >
        <EncabezadoHoja formato={formato} examen={examen} docente={docente} />
        {children}
      </div>
    </div>
  );
}

export default MiniaturaHoja;
