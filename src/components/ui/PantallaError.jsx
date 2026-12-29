import React, { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';
import Boton from './Boton';
import Tarjeta from './Tarjeta';

/**
 * Sale en lugar de una pantalla que no se pudo mostrar. Lo más común: no se descargó, porque no hay
 * conexión o porque se publicó una versión nueva mientras la app estaba abierta. Recargar lo resuelve.
 * No se recarga sola: se perdería lo que haya sin guardar en otras pantallas.
 */
export default function PantallaError({ completa = false }) {
  const error = useRouteError();
  useEffect(() => { console.error('No se pudo mostrar la pantalla', error); }, [error]);
  const sinConexion = typeof navigator !== 'undefined' && navigator.onLine === false;

  return (
    <div className={completa ? 'min-h-screen flex items-center justify-center p-4 bg-[#f8f9fa] dark:bg-gray-900' : ''}>
      <Tarjeta relleno="ninguno" className="p-8 text-center max-w-lg mx-auto" role="alert">
        <span className="material-symbols-outlined text-[40px] text-gray-500 dark:text-gray-400" aria-hidden="true">
          {sinConexion ? 'wifi_off' : 'refresh'}
        </span>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mt-3">No se pudo abrir esta pantalla</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-2 mb-6">
          {sinConexion
            ? 'Parece que no tienes conexión a internet. Cuando vuelva, recarga la página.'
            : 'Puede que haya una versión nueva de QuizAI o que la conexión haya fallado. Recarga la página para continuar.'}
        </p>
        <Boton onClick={() => window.location.reload()}>Recargar la página</Boton>
      </Tarjeta>
    </div>
  );
}
