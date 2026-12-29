import { useEffect, useState } from 'react';
import { obtenerLogros } from '../api/logros';

/** 6.12 Racha e insignias del estudiante. Si fallan, el resto de la pantalla sigue funcionando. */
export function useLogros() {
  const [estado, setEstado] = useState({ logros: null, error: null });
  useEffect(() => {
    let vigente = true;
    obtenerLogros()
      .then((logros) => { if (vigente) setEstado({ logros, error: null }); })
      .catch((err) => { if (vigente) setEstado({ logros: null, error: err.message }); });
    return () => { vigente = false; };
  }, []);
  return estado;
}

export default useLogros;
