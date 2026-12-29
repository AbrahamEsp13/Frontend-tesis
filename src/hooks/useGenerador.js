import { useState } from 'react';
import * as api from '../api/cuestionarios';
import { useSesion } from '../context/sesion';
import { COMPLEJIDAD_PREDETERMINADA } from '../utils/complejidad';
import { OPCION_MULTIPLE } from '../utils/tipos';
import { problemaRango, textoRango } from '../utils/rangoPaginas';
import { useAnalisisDocumento } from './useAnalisisDocumento';

/**
 * Formulario "Crear examen" y la llamada a la IA.
 * Devuelve las mismas props que espera <VistaCrearExamen> (excepto `creditos`).
 */
export function useGenerador({ notificar, onGenerado }) {
  const { usuario, creditos, actualizarUsuario, refrescarCreditos } = useSesion();

  // null = usar la preferencia guardada en Configuración (si cambia allá, el formulario la sigue)
  const [complejidadElegida, setComplejidad] = useState(null);
  const complejidad = complejidadElegida ?? usuario?.complejidad_preferida ?? COMPLEJIDAD_PREDETERMINADA;

  const [nombreExamen, setNombreExamen] = useState('');
  const [materia, setMateria] = useState('');
  const [archivo, setArchivoElegido] = useState(null);
  // Fase 3: el PDF se analiza al elegirlo (páginas y capítulos)
  const analisis = useAnalisisDocumento();
  const { documento, capitulosElegidos } = analisis;
  const setArchivo = (nuevo) => {
    setArchivoElegido(nuevo);
    analisis.analizar(nuevo);
  };
  const [numPreguntas, setNumPreguntas] = useState(5);
  // 4.2: tipos de pregunta a generar (al menos uno)
  const [tipos, setTipos] = useState([OPCION_MULTIPLE]);
  const alternarTipo = (tipo) => setTipos((actuales) => (actuales.includes(tipo)
    ? (actuales.length > 1 ? actuales.filter((t) => t !== tipo) : actuales)
    : [...actuales, tipo]));
  // Documentos largos (fase 1): solo estas páginas del PDF. Texto del input; vacío = sin límite.
  const [paginaInicio, setPaginaInicio] = useState('');
  const [paginaFin, setPaginaFin] = useState('');
  // Fase 2: tema o enfoque (opcional)
  const [tema, setTema] = useState('');
  const [cargando, setCargando] = useState(false);

  const validar = () => {
    if (!nombreExamen.trim()) return 'Por favor, dale un título a tu examen.';
    if (!materia) return 'Por favor, selecciona una materia.';
    if (!archivo) return 'Por favor, selecciona un archivo PDF primero.';
    if (analisis.analizando) return 'Espera a que termine de leerse el documento.';
    return capitulosElegidos.length ? null : problemaRango(paginaInicio, paginaFin, documento?.paginas_totales);
  };

  const generarCuestionario = async () => {
    const problema = validar();
    if (problema) {
      notificar('Atención', problema, 'warning');
      return;
    }

    setCargando(true);
    try {
      // Si el backend responde con error (p. ej. créditos agotados), api lanza su 'detail'
      // Con capítulos elegidos no se envía el rango de páginas (el backend no acepta ambos)
      const porCapitulos = capitulosElegidos.length > 0;
      const resultado = await api.generarCuestionario({
        archivo, documentoId: documento?.documento_id, capitulos: capitulosElegidos,
        numPreguntas, nombreExamen, materia, complejidad, tipos,
        paginaInicio: porCapitulos ? null : Number(paginaInicio) || null,
        paginaFin: porCapitulos ? null : Number(paginaFin) || null,
        tema,
      });

      const capitulos = resultado?.capitulos?.length ? resultado.capitulos.map((t) => `«${t}»`).join(', ') : '';
      const rango = capitulos ? `${resultado.capitulos.length === 1 ? 'el capítulo' : 'los capítulos'} ${capitulos}` : textoRango(resultado);
      const sobre = resultado?.tema ? ` sobre «${resultado.tema}»` : '';
      notificar('¡Cuestionario Generado!', `La IA ha procesado ${rango || 'el PDF'}${sobre}. Ve a tu historial para revisarlo y publicarlo.`, 'exito');

      // El backend devuelve el saldo restante; si no viene, descontamos uno localmente
      actualizarUsuario({ creditos_disponibles: resultado?.creditos_disponibles ?? creditos - 1 });

      setNombreExamen('');
      setMateria('');
      setArchivo(null);
      setPaginaInicio('');
      setPaginaFin('');
      setTema('');
      setComplejidad(null);
      onGenerado?.();
    } catch (err) {
      // 403 = créditos agotados: sincronizamos el saldo para que el formulario se bloquee
      if (err.status === 403) refrescarCreditos();
      // 404 con documento analizado = el análisis caducó (24 h): se vuelve a analizar el mismo archivo
      if (err.status === 404 && documento) {
        analisis.analizar(archivo);
        notificar('Documento caducado', 'El documento se guardaba 24 horas y ya caducó. Lo estamos leyendo de nuevo; vuelve a elegir los capítulos y a generar.', 'warning');
        return;
      }
      const sinCreditos = err.message.includes('créditos');
      // 422 = algo del formulario (páginas que no existen, tema que no está): un aviso, no un fallo
      const titulo = sinCreditos ? 'Créditos Agotados' : err.status === 422 ? 'Revisa los datos' : 'Error en la Generación';
      notificar(titulo, err.message, sinCreditos || err.status === 422 ? 'warning' : 'error');
    } finally {
      setCargando(false);
    }
  };

  return {
    nombreExamen, setNombreExamen,
    materia, setMateria,
    numPreguntas, setNumPreguntas,
    complejidad, setComplejidad,
    tipos, alternarTipo,
    archivo, setArchivo,
    documento, analizandoDocumento: analisis.analizando, paginasEnAnalisis: analisis.paginasEnAnalisis,
    errorAnalisis: analisis.errorAnalisis,
    capitulosElegidos, alternarCapitulo: analisis.alternarCapitulo, limpiarCapitulos: analisis.limpiarCapitulos,
    paginaInicio, setPaginaInicio,
    paginaFin, setPaginaFin,
    tema, setTema,
    cargando,
    generarCuestionario,
  };
}

export default useGenerador;
