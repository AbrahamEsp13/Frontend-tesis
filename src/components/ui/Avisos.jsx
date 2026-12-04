import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Avisos no bloqueantes (5.9): los mensajes de éxito ("Cambios guardados") salen en una esquina y
// se cierran solos, sin interrumpir. Los errores y las confirmaciones siguen en ventana (Dialogo).

/** Tiempo en pantalla: más largo si el mensaje es largo (4 a 10 segundos). */
const duracionDe = ({ titulo, mensaje }) =>
  Math.min(10000, 4000 + 45 * (String(titulo ?? '').length + String(mensaje ?? '').length));

/** Un aviso: se cierra solo; se detiene mientras el puntero o el foco están encima. */
function Aviso({ aviso, cerrar }) {
  const [pausado, setPausado] = useState(false);
  const restante = useRef(duracionDe(aviso));

  useEffect(() => {
    if (pausado) return undefined;
    const inicio = Date.now();
    const temporizador = setTimeout(() => cerrar(aviso.id), restante.current);
    return () => {
      clearTimeout(temporizador);
      restante.current = Math.max(1500, restante.current - (Date.now() - inicio));
    };
  }, [pausado, aviso.id, cerrar]);

  return (
    <li
      className="pointer-events-auto flex items-start gap-3 w-full sm:w-96 p-4 rounded-2xl bg-white dark:bg-gray-800 border border-green-200 dark:border-green-800/60 shadow-lg animate-aviso-entra motion-reduce:animate-none"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <span className="material-symbols-outlined text-green-600 dark:text-green-400 shrink-0" aria-hidden="true">check_circle</span>
      <div className="flex-1 min-w-0">
        <p className="m-0 text-sm font-bold text-gray-900 dark:text-white">{aviso.titulo}</p>
        {aviso.mensaje && <p className="m-0 mt-0.5 text-sm text-gray-600 dark:text-gray-300 break-words">{aviso.mensaje}</p>}
      </div>
      <button
        type="button"
        onClick={() => cerrar(aviso.id)}
        aria-label="Cerrar aviso"
        className="shrink-0 -m-1 w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent border-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
      </button>
    </li>
  );
}

/**
 * Pila de avisos abajo a la derecha (abajo y a lo ancho en celular), encima de las ventanas.
 * avisos = [{ id, titulo, mensaje }]. La región existe siempre para que los lectores de pantalla
 * anuncien cada aviso nuevo.
 */
function Avisos({ avisos, cerrar }) {
  return createPortal(
    <div role="status" aria-live="polite" className="fixed bottom-4 left-4 right-4 sm:left-auto z-[120] pointer-events-none">
      <ol className="m-0 p-0 list-none flex flex-col items-end gap-2">
        {avisos.map((aviso) => <Aviso key={aviso.id} aviso={aviso} cerrar={cerrar} />)}
      </ol>
    </div>,
    document.body,
  );
}

export default Avisos;
