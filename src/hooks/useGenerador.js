import { useState } from 'react';
import * as api from '../api/cuestionarios';
import { useSesion } from '../context/sesion';
import { COMPLEJIDAD_PREDETERMINADA } from '../utils/complejidad';
import { OPCION_MULTIPLE } from '../utils/tipos';
import { problemaRango, textoRango } from '../utils/rangoPaginas';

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
  const [archivo, setArchivo] = useState(null);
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
    return problemaRango(paginaInicio, paginaFin);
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
      const resultado = await api.generarCuestionario({
        archivo, numPreguntas, nombreExamen, materia, complejidad, tipos,
        paginaInicio: Number(paginaInicio) || null, paginaFin: Number(paginaFin) || null, tema,
      });

      const rango = textoRango(resultado);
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
    paginaInicio, setPaginaInicio,
    paginaFin, setPaginaFin,
    tema, setTema,
    cargando,
    generarCuestionario,
  };
}

export default useGenerador;
