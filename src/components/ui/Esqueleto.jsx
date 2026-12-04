import React from 'react';
import Tarjeta from './Tarjeta';

// Estados de carga con esqueletos (5.8): bloques grises con la forma aproximada del contenido,
// en lugar del ícono girando. Así la pantalla no salta cuando llegan los datos.
// Para lectores de pantalla, cada estado se anuncia una vez con su texto ("Cargando tus clases...").

/** Un bloque gris que late suavemente (quieto si el sistema pide reducir el movimiento). */
export function Esqueleto({ className = '' }) {
  return <span className={`block rounded-lg bg-gray-200 dark:bg-gray-700/60 animate-pulse motion-reduce:animate-none ${className}`} aria-hidden="true" />;
}

/** Contenedor de un estado de carga: anuncia el texto y oculta los bloques a los lectores de pantalla. */
function Cargando({ texto, className = '', children }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{texto}</span>
      {children}
    </div>
  );
}

/** Una tarjeta de la lista: título, una línea de detalle y unas etiquetas. */
function TarjetaEsqueleto({ ancho }) {
  return (
    <Tarjeta relleno="ninguno" className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-3">
          <Esqueleto className={`h-5 ${ancho}`} />
          <Esqueleto className="h-3.5 w-1/3" />
          <div className="flex gap-2 pt-1">
            <Esqueleto className="h-6 w-20 rounded-full" />
            <Esqueleto className="h-6 w-24 rounded-full" />
          </div>
        </div>
        <Esqueleto className="h-9 w-24 rounded-xl shrink-0" />
      </div>
    </Tarjeta>
  );
}

const ANCHOS = ['w-2/3', 'w-1/2', 'w-3/5', 'w-2/5'];

/** Lista de tarjetas (documentos, clases, resultados, preguntas del banco...). */
export function EsqueletoLista({ texto = 'Cargando...', filas = 3, className = '' }) {
  return (
    <Cargando texto={texto} className={`space-y-5 ${className}`}>
      {Array.from({ length: filas }, (_, i) => <TarjetaEsqueleto key={i} ancho={ANCHOS[i % ANCHOS.length]} />)}
    </Cargando>
  );
}

/** Una pantalla completa: tarjeta de encabezado (título y cifras) y bloques de contenido. */
export function EsqueletoPagina({ texto = 'Cargando...', bloques = 2, className = '' }) {
  return (
    <Cargando texto={texto} className={`space-y-6 ${className}`}>
      <Tarjeta relleno="ninguno" className="p-6 sm:p-8">
        <div className="flex flex-wrap justify-between items-start gap-6">
          <div className="flex-1 min-w-[12rem] space-y-3">
            <Esqueleto className="h-3.5 w-24" />
            <Esqueleto className="h-8 w-3/4" />
            <Esqueleto className="h-4 w-1/2" />
          </div>
          <div className="flex gap-6">
            <Esqueleto className="h-14 w-16" />
            <Esqueleto className="h-14 w-16" />
          </div>
        </div>
      </Tarjeta>
      {Array.from({ length: bloques }, (_, i) => (
        <Tarjeta key={i} relleno="ninguno" className="p-6 space-y-3">
          <Esqueleto className={`h-5 ${ANCHOS[i % ANCHOS.length]}`} />
          <Esqueleto className="h-3.5 w-full" />
          <Esqueleto className="h-3.5 w-5/6" />
          <Esqueleto className="h-3.5 w-2/3" />
        </Tarjeta>
      ))}
    </Cargando>
  );
}

/** Renglones sueltos, para dentro de un diálogo o una tarjeta. */
export function EsqueletoRenglones({ texto = 'Cargando...', renglones = 3, className = '' }) {
  return (
    <Cargando texto={texto} className={`space-y-3 ${className}`}>
      {Array.from({ length: renglones }, (_, i) => (
        <Esqueleto key={i} className={`h-10 ${['w-full', 'w-11/12', 'w-4/5'][i % 3]}`} />
      ))}
    </Cargando>
  );
}
