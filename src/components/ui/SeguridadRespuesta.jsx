import React from 'react';

const OPCIONES = [
  { valor: true, texto: 'Seguro', icono: 'verified', activo: 'border-green-500 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  { valor: false, texto: 'Lo estoy adivinando', icono: 'help', activo: 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
];

/**
 * Mientras responde: el estudiante indica (opcional) qué tan seguro está.
 * Volver a pulsar la opción marcada la desmarca. No cambia la calificación.
 */
export function SelectorSeguridad({ valor, onCambiar, deshabilitado = false }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Qué tan seguro estás de tu respuesta">
      <span className="text-xs font-bold text-gray-500 dark:text-gray-400 mr-1">¿Qué tan seguro estás?</span>
      {OPCIONES.map((op) => {
        const marcada = valor === op.valor;
        return (
          <button
            key={op.texto}
            type="button"
            aria-pressed={marcada}
            disabled={deshabilitado}
            onClick={() => onCambiar(op.valor)}
            className={`flex items-center gap-1.5 py-1.5 px-3 rounded-full border-2 text-xs font-bold cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-marca-400 disabled:cursor-not-allowed disabled:opacity-50 ${marcada ? op.activo : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:border-gray-300'}`}
          >
            <span className="material-symbols-outlined text-[16px]">{op.icono}</span> {op.texto}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Después de entregar: qué marcó el estudiante y, si falló estando seguro, el aviso.
 * No muestra nada si no indicó su seguridad.
 */
export function EtiquetaSeguridad({ valor, acerto }) {
  if (valor === undefined || valor === null) return null;
  if (valor === true && !acerto) {
    return (
      <p className="flex items-start gap-2 text-sm font-bold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg p-3">
        <span className="material-symbols-outlined text-[18px]">priority_high</span>
        <span>Error con seguridad: estabas seguro y no era correcta. Vale la pena repasar este concepto.</span>
      </p>
    );
  }
  const texto = valor
    ? 'Respondiste con seguridad.'
    : acerto ? 'Acertaste, pero estabas adivinando: repásalo para afianzarlo.' : 'Estabas adivinando.';
  return (
    <p className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400">
      <span className="material-symbols-outlined text-[16px]">{valor ? 'verified' : 'help'}</span> {texto}
    </p>
  );
}
