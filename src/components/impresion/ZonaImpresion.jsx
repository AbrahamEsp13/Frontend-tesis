import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import DocumentoExamen from './DocumentoExamen';
import { MARGENES, papelDe, textosMargen } from '../../utils/impresion';

/** Texto seguro dentro de content: "..." en CSS. */
const cadenaCss = (texto) => `"${String(texto ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\s+/g, ' ')}"`;

/**
 * Reglas de página: tamaño, márgenes y, desde la segunda hoja, un encabezado compacto
 * (escuela y título) y "Página N de M". Los recuadros de margen (@top-left, @bottom-right...)
 * los dibujan Chrome y Edge; en otros navegadores simplemente no aparecen.
 * La vista previa (VistaPreviaImpresion) dibuja lo mismo.
 */
function reglasDePagina({ tamano, formato, examen }) {
  const { compacto, pie } = textosMargen({ formato, examen });
  const m = MARGENES;
  const estilo = 'font-family: sans-serif; font-size: 8pt; color: #555;';
  return `
@page {
  size: ${papelDe(tamano).css};
  margin: ${m.arriba}mm ${m.derecha}mm ${m.abajo}mm ${m.izquierda}mm;
  @top-left { content: ${cadenaCss(compacto)}; ${estilo} }
  @bottom-left { content: ${cadenaCss(pie)}; ${estilo} }
  @bottom-right { content: "Página " counter(page) " de " counter(pages); ${estilo} }
}
@page :first { @top-left { content: none; } }`;
}

/**
 * Monta el documento fuera de la app (en <body>) y abre el diálogo de impresión del navegador;
 * desde ahí también se guarda como PDF. Las reglas de index.css ocultan todo lo demás al imprimir.
 * trabajo = { formato, examen, docente, secciones, tamano, versiones, diseno }; alTerminar se llama al cerrar el diálogo.
 */
function ZonaImpresion({ trabajo, alTerminar }) {
  const [contenedor] = useState(() => {
    const div = document.createElement('div');
    div.id = 'zona-impresion';
    return div;
  });
  const terminado = useRef(false);
  const alTerminarRef = useRef(alTerminar);
  useEffect(() => { alTerminarRef.current = alTerminar; });

  useEffect(() => {
    document.body.appendChild(contenedor);
    const terminar = () => {
      if (terminado.current) return;
      terminado.current = true;
      alTerminarRef.current?.();
    };
    window.addEventListener('afterprint', terminar);
    // Se imprime cuando los logos ya están listos (si no, la primera hoja saldría sin ellos)
    const imagenes = [...contenedor.querySelectorAll('img')];
    let vigente = true;
    Promise.all(imagenes.map((img) => img.decode().catch(() => {}))).then(() => {
      if (!vigente) return;
      window.print();
      setTimeout(terminar, 500); // por si el navegador no avisa con afterprint
    });
    return () => {
      vigente = false;
      window.removeEventListener('afterprint', terminar);
      contenedor.remove();
    };
  }, [contenedor]);

  return createPortal(
    <>
      <style>{reglasDePagina(trabajo)}</style>
      <DocumentoExamen formato={trabajo.formato} examen={trabajo.examen} docente={trabajo.docente} secciones={trabajo.secciones} versiones={trabajo.versiones} diseno={trabajo.diseno} />
    </>,
    contenedor,
  );
}

export default ZonaImpresion;
