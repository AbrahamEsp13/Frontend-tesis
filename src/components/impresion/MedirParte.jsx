import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { SeccionDocumento } from './DocumentoExamen';

/**
 * Dibuja una parte del documento con el ancho real de la hoja y mide sus bloques (data-bloque),
 * para repartirla en páginas con paginar (utils/impresion.js). Quien la usa la pone fuera de la vista.
 * Vuelve a medir si cambia de alto (p. ej. cuando termina de cargar el logo del formato).
 * alMedir({ bloques, altoTotal, repetir }) en px, relativos al inicio de la parte.
 */
function MedirParte({ parte, formato, docente, diseno, anchoMm, alMedir }) {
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
      alMedirRef.current({ bloques, altoTotal: seccion.getBoundingClientRect().height, repetir });
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(seccion);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={ref} className="bg-white text-gray-900 font-impresion" style={{ width: `${anchoMm}mm` }}>
      <SeccionDocumento parte={parte} formato={formato} docente={docente} diseno={diseno} />
    </div>
  );
}

export default MedirParte;
