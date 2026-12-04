import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import MedirParte from './MedirParte';
import { PX_POR_MM, areaUtil, claveConteo, paginar, partesDocumento } from '../../utils/impresion';

/**
 * Mide fuera de la vista cuántas páginas ocupa el examen (sin la hoja de respuestas ni la clave)
 * con cada diseño de `disenos` (5.4). Avisa con alContar(claveConteo(...), paginas).
 */
function ContarPaginas({ examen, formato, docente, tamano, disenos, alContar }) {
  const parte = useMemo(() => partesDocumento({ examen, secciones: { examen: true } })[0], [examen]);
  const area = areaUtil(tamano);
  const altoPagina = area.alto * PX_POR_MM;
  return createPortal(
    <div className="fixed top-0 left-[-10000px] invisible pointer-events-none" aria-hidden="true">
      {disenos.map((diseno) => {
        const clave = claveConteo(diseno, tamano, formato);
        return (
          <MedirParte
            key={clave}
            parte={parte}
            formato={formato}
            docente={docente}
            diseno={diseno}
            anchoMm={area.ancho}
            alMedir={(medida) => alContar(clave, paginar({ ...medida, altoPagina }).length)}
          />
        );
      })}
    </div>,
    document.body,
  );
}

export default ContarPaginas;
