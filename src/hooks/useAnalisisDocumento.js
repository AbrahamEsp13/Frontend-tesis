import { useRef, useState } from 'react';
import { analizarDocumento } from '../api/documentos';

/**
 * Documentos largos (fase 3): al elegir un PDF se analiza enseguida (páginas y capítulos), para que el
 * docente pueda marcar capítulos antes de generar. Si el análisis falla, se puede generar igual subiendo
 * el PDF (con el documento completo o un rango de páginas).
 */
export function useAnalisisDocumento() {
  const [documento, setDocumento] = useState(null);
  const [analizando, setAnalizando] = useState(false);
  // { mensaje, puedeGenerar }: con 400 (PDF dañado o sin texto) o 413 (más de 25 MB) tampoco se podrá generar
  const [errorAnalisis, setErrorAnalisis] = useState(null);
  const [capitulosElegidos, setCapitulosElegidos] = useState([]);
  // Si el docente cambia de archivo a mitad del análisis, la respuesta vieja se ignora
  const turno = useRef(0);

  const analizar = async (archivo) => {
    const mio = ++turno.current;
    setDocumento(null);
    setCapitulosElegidos([]);
    setErrorAnalisis(null);
    if (!archivo) {
      setAnalizando(false);
      return;
    }
    setAnalizando(true);
    try {
      const resultado = await analizarDocumento(archivo);
      if (mio === turno.current) setDocumento(resultado);
    } catch (err) {
      if (mio === turno.current) setErrorAnalisis({ mensaje: err.message, puedeGenerar: ![400, 413].includes(err.status) });
    } finally {
      if (mio === turno.current) setAnalizando(false);
    }
  };

  const alternarCapitulo = (indice) => setCapitulosElegidos((actuales) => (actuales.includes(indice)
    ? actuales.filter((i) => i !== indice)
    : [...actuales, indice].sort((a, b) => a - b)));

  return {
    documento, analizando, errorAnalisis, capitulosElegidos,
    analizar, alternarCapitulo, limpiarCapitulos: () => setCapitulosElegidos([]),
  };
}

export default useAnalisisDocumento;
