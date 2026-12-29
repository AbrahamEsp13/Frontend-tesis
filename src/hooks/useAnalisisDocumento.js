import { useEffect, useRef, useState } from 'react';
import { analizarDocumento, obtenerDocumento } from '../api/documentos';

// 4.3: el backend analiza en segundo plano; se consulta el estado cada ESPERA_CONSULTA ms
const ESPERA_CONSULTA = 1500;
const esperar = (ms) => new Promise((resolver) => { setTimeout(resolver, ms); });

/**
 * Documentos largos (fase 3): al elegir un PDF se analiza enseguida (páginas y capítulos), para que el
 * docente pueda marcar capítulos antes de generar. Si el análisis falla, se puede generar igual subiendo
 * el PDF (con el documento completo o un rango de páginas).
 */
export function useAnalisisDocumento() {
  const [documento, setDocumento] = useState(null);
  const [analizando, setAnalizando] = useState(false);
  // Mientras se analiza: cuántas páginas tiene (el backend las cuenta antes de empezar)
  const [paginasEnAnalisis, setPaginasEnAnalisis] = useState(null);
  // { mensaje, puedeGenerar }: con 400 (PDF dañado o sin texto) o 413 (más de 25 MB) tampoco se podrá generar
  const [errorAnalisis, setErrorAnalisis] = useState(null);
  const [capitulosElegidos, setCapitulosElegidos] = useState([]);
  // Si el docente cambia de archivo a mitad del análisis (o sale de la vista), la respuesta vieja se ignora
  const turno = useRef(0);
  useEffect(() => () => { turno.current += 1; }, []);

  const analizar = async (archivo) => {
    const mio = ++turno.current;
    const vigente = () => mio === turno.current;
    setDocumento(null);
    setCapitulosElegidos([]);
    setErrorAnalisis(null);
    setPaginasEnAnalisis(null);
    if (!archivo) {
      setAnalizando(false);
      return;
    }
    setAnalizando(true);
    try {
      let resultado = await analizarDocumento(archivo);
      while (vigente() && resultado.estado === 'procesando') {
        setPaginasEnAnalisis(resultado.paginas_totales);
        await esperar(ESPERA_CONSULTA);
        if (!vigente()) return;
        resultado = await obtenerDocumento(resultado.documento_id);
      }
      if (!vigente()) return;
      // Sin texto o dañado: el análisis falló y generar con el mismo PDF también fallaría
      if (resultado.estado === 'error') setErrorAnalisis({ mensaje: resultado.error, puedeGenerar: false });
      else setDocumento(resultado);
    } catch (err) {
      if (vigente()) setErrorAnalisis({ mensaje: err.message, puedeGenerar: ![400, 413].includes(err.status) });
    } finally {
      if (vigente()) {
        setAnalizando(false);
        setPaginasEnAnalisis(null);
      }
    }
  };

  const alternarCapitulo = (indice) => setCapitulosElegidos((actuales) => (actuales.includes(indice)
    ? actuales.filter((i) => i !== indice)
    : [...actuales, indice].sort((a, b) => a - b)));

  return {
    documento, analizando, paginasEnAnalisis, errorAnalisis, capitulosElegidos,
    analizar, alternarCapitulo, limpiarCapitulos: () => setCapitulosElegidos([]),
  };
}

export default useAnalisisDocumento;
