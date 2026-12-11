import React, { useEffect, useState } from 'react';
import { claseConCodigo, unirseAClase } from '../../api/clases';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { EsqueletoPagina } from '../ui/Esqueleto';

/**
 * 6.9 Enlace del QR de una clase (/app/unirse/CODIGO): el estudiante ve qué clase es
 * y confirma que se une (no se une solo al abrirlo, por si escaneó el QR equivocado).
 */
function VistaUnirse({ codigo, alUnirse, irAEvaluaciones, notificar }) {
  const [estado, setEstado] = useState({ datos: null, error: null });
  const [uniendo, setUniendo] = useState(false);

  useEffect(() => {
    let vigente = true;
    claseConCodigo(codigo)
      .then((datos) => { if (vigente) setEstado({ datos, error: null }); })
      .catch((err) => {
        if (!vigente) return;
        const error = err.status === 404
          ? 'Este código ya no abre ninguna clase. Puede que tu docente haya generado uno nuevo: pídele el QR o el código actual.'
          : err.message;
        setEstado({ datos: null, error });
      });
    return () => { vigente = false; };
  }, [codigo]);

  const unirme = async () => {
    setUniendo(true);
    try {
      const { mensaje } = await unirseAClase(codigo);
      notificar('¡Listo!', `${mensaje}. Ya puedes ver sus evaluaciones.`, 'exito');
      alUnirse();
    } catch (err) {
      notificar('No pudiste unirte', err.message, 'error');
      setUniendo(false);
    }
  };

  const { datos, error } = estado;
  if (!datos && !error) return <EsqueletoPagina texto="Buscando la clase..." />;

  return (
    <div className="max-w-lg mx-auto pb-16 pt-4">
      <Tarjeta className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center bg-marca-100 text-marca-600 dark:bg-marca-900/40 dark:text-marca-300">
          <span className="material-symbols-outlined text-3xl" aria-hidden="true">{error ? 'help' : 'school'}</span>
        </div>

        {error ? (
          <>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No encontramos la clase</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">{error}</p>
            <Boton className="w-full" onClick={irAEvaluaciones}>Ir a Mis evaluaciones</Boton>
          </>
        ) : datos.ya_inscrito ? (
          <>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Ya estás en esta clase</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              Perteneces a <strong>{datos.clase.nombre}</strong>{datos.clase.docente ? ` de ${datos.clase.docente}` : ''}.
            </p>
            <Boton className="w-full" onClick={irAEvaluaciones}>Ver mis evaluaciones</Boton>
          </>
        ) : (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-marca-700 dark:text-marca-300 mb-1">Unirte a la clase</p>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{datos.clase.nombre}</h2>
            {datos.clase.docente && <p className="text-gray-600 dark:text-gray-300 mt-1">Docente: {datos.clase.docente}</p>}
            {datos.clase.descripcion && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{datos.clase.descripcion}</p>}
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-4 mb-6">
              Al unirte verás las evaluaciones que tu docente asigne a esta clase, y tu docente verá tus resultados en ellas.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Boton variante="secundario" className="flex-1" onClick={irAEvaluaciones} disabled={uniendo}>Ahora no</Boton>
              <Boton className="flex-1" icono="group_add" onClick={unirme} cargando={uniendo} textoCargando="Uniendo...">
                Unirme
              </Boton>
            </div>
          </>
        )}
      </Tarjeta>
    </div>
  );
}

export default VistaUnirse;
