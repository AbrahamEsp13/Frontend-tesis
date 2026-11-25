import { useEffect, useState } from 'react';
import { resumenDocente } from '../api/docente';

/**
 * Resumen del inicio del docente. Se vuelve a pedir cuando cambia `version`
 * (p. ej. la lista del historial tras publicar desde el inicio).
 */
export function useResumenDocente(version) {
  const [estado, setEstado] = useState({ resumen: null, error: null });

  useEffect(() => {
    let vigente = true;
    resumenDocente()
      .then((resumen) => { if (vigente) setEstado({ resumen, error: null }); })
      .catch((err) => { if (vigente) setEstado((previo) => ({ resumen: previo.resumen, error: err.message })); });
    return () => { vigente = false; };
  }, [version]);

  return estado;
}

export default useResumenDocente;
