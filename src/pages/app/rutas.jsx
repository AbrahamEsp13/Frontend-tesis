import React, { useEffect } from 'react';
import { Navigate, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { useSesion } from '../../context/sesion';
import { RUTAS, rutaInicio, rutaResultados, rutaRevisionPropia, rutaRevisionDocente } from '../../rutas';
import { useResultados } from '../../hooks/useResultados';
import { useClases } from '../../hooks/useClases';
import { useMisResultados, useRevisionIntento } from '../../hooks/useMisResultados';
import { exportarExamen } from '../../utils/exportarExamen';
import { reportarPregunta } from '../../api/cuestionarios';

import VistaComunidad from '../../components/dashboard/VistaComunidad';
import VistaInicioDocente from '../../components/dashboard/VistaInicioDocente';
import { useResumenDocente } from '../../hooks/useResumenDocente';
import VistaCrearExamen from '../../components/dashboard/VistaCrearExamen';
import VistaHistorialDocente from '../../components/dashboard/VistaHistorialDocente';
import VistaPanelEstudiante from '../../components/dashboard/VistaPanelEstudiante';
import VistaExamen from '../../components/dashboard/VistaExamen';
import VistaConfiguracion from '../../components/dashboard/VistaConfiguracion';
import VistaResultados from '../../components/dashboard/VistaResultados';
import VistaClases from '../../components/dashboard/VistaClases';
import VistaMisResultados from '../../components/dashboard/VistaMisResultados';
import VistaRevisionIntento from '../../components/dashboard/VistaRevisionIntento';

// Cada ruta es un envoltorio delgado: toma lo que necesita del layout (useOutletContext)
// y renderiza la vista correspondiente. La lógica vive en los hooks del layout.

// ---------- Guardias ----------

/** /app sin subruta (o una desconocida): manda a la pantalla inicial del rol. */
export function InicioSegunRol() {
  const { rol } = useSesion();
  return <Navigate to={rutaInicio(rol)} replace />;
}

/** Solo deja pasar al rol indicado; a los demás los manda a su pantalla inicial. */
export function SoloRol({ rol: requerido, children }) {
  const { rol } = useSesion();
  return rol === requerido ? children : <Navigate to={rutaInicio(rol)} replace />;
}

// ---------- Efectos compartidos ----------

// Los créditos se regeneran cada día en el backend: el docente consulta su saldo real
// en las pantallas donde los usa, en lugar de confiar en el valor guardado.
// (No en todas: VistaPerfil recarga su formulario cuando cambia el usuario.)
function useRefrescarCreditos() {
  const { refrescarCreditos } = useSesion();
  useEffect(() => { refrescarCreditos(); }, [refrescarCreditos]);
}

function useCargarHistorial() {
  const { historial } = useOutletContext();
  const { cargar } = historial;
  useEffect(() => { cargar(); }, [cargar]);
  return historial;
}

// ---------- Docente ----------

/** Inicio del docente: entregas recientes, pendientes y clases. */
export function RutaInicioDocente() {
  const { abrirExamen, setModalPublicar } = useOutletContext();
  const { usuario, creditos } = useSesion();
  const navigate = useNavigate();
  useRefrescarCreditos();
  const historial = useCargarHistorial();
  // Al publicar desde aquí cambia el historial: el resumen se vuelve a pedir
  const { resumen, error } = useResumenDocente(historial.lista);

  const abrirBorrador = (id) => {
    const registro = historial.lista.find((r) => r.id === id);
    if (registro) abrirExamen(registro);
    else navigate(RUTAS.historial);
  };

  return (
    <VistaInicioDocente
      nombre={usuario?.nombre}
      creditos={creditos}
      resumen={resumen}
      error={error}
      ir={(vista) => navigate(RUTAS[vista])}
      verResultados={(id) => navigate(rutaResultados(id))}
      revisarIntento={(examenId, intentoId) => navigate(rutaRevisionDocente(examenId, intentoId))}
      abrirBorrador={abrirBorrador}
      publicar={(id) => setModalPublicar({ abierto: true, id })}
    />
  );
}

export function RutaComunidad() {
  const { clonarDesdeComunidad } = useOutletContext();
  useRefrescarCreditos();
  return <VistaComunidad clonarCuestionario={clonarDesdeComunidad} />;
}

export function RutaCrearExamen() {
  const { generador } = useOutletContext();
  const { creditos } = useSesion();
  useRefrescarCreditos();
  return <VistaCrearExamen {...generador} creditos={creditos} />;
}

export function RutaHistorial() {
  const { setVista, abrirExamen, setModalPublicar, setModalConfirmarEliminar } = useOutletContext();
  const historial = useCargarHistorial();
  const navigate = useNavigate();
  return (
    <VistaHistorialDocente
      verResultados={(id) => navigate(rutaResultados(id))}
      listaHistorial={historial.lista}
      cargandoHistorial={historial.cargando}
      setVista={setVista}
      iniciarExamen={abrirExamen}
      exportarExamen={exportarExamen}
      despublicarCuestionario={historial.despublicar}
      abrirModalPublicar={(id) => setModalPublicar({ abierto: true, id })}
      eliminarExamen={(id) => setModalConfirmarEliminar({ abierto: true, id })}
      compartirEnComunidad={historial.compartir}
    />
  );
}

/** Resultados de un examen: el examen sale del historial (trae la clave) y los intentos del backend. */
export function RutaResultados() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { abrirExamen } = useOutletContext();
  const historial = useCargarHistorial();
  const resultados = useResultados(id);
  const examen = historial.lista.find((registro) => String(registro.id) === id);

  if (!examen) {
    if (historial.cargando || !historial.cargado) {
      return (
        <div className="flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20">
          <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando...
        </div>
      );
    }
    return <Navigate to={RUTAS.historial} replace />; // no existe o es de otro docente
  }

  return (
    <VistaResultados
      examen={examen}
      {...resultados}
      volver={() => navigate(RUTAS.historial)}
      revisarIntento={(intentoId) => navigate(rutaRevisionDocente(examen.id, intentoId))}
      editarPregunta={(indice) => abrirExamen(examen, { pregunta: indice, editar: true })}
    />
  );
}

/** Docente: revisión del intento de un estudiante (desde Resultados). */
export function RutaRevisionDocente() {
  const { id, intentoId } = useParams();
  const navigate = useNavigate();
  const { revision, error } = useRevisionIntento(intentoId);
  return (
    <VistaRevisionIntento
      revision={revision}
      error={error}
      volver={() => navigate(rutaResultados(id))}
      textoVolver="Resultados del examen"
    />
  );
}

export function RutaClases() {
  const { notificar } = useOutletContext();
  const historial = useCargarHistorial(); // los exámenes del docente, para asignarlos
  return <VistaClases examenes={historial.lista} notificar={notificar} />;
}

// ---------- Estudiante ----------

export function RutaMisEvaluaciones() {
  const { setModalConfirmarInicio, notificar } = useOutletContext();
  const historial = useCargarHistorial();
  const clases = useClases({ notificar });
  const { porExamen } = useMisResultados();
  const navigate = useNavigate();
  // Al unirse o salir de una clase cambian las evaluaciones visibles
  const conRecarga = (accion) => async (valor) => {
    const ok = await accion(valor);
    if (ok) historial.cargar();
    return ok;
  };
  return (
    <VistaPanelEstudiante
      listaHistorial={historial.lista}
      cargandoHistorial={historial.cargando}
      clases={clases.clases}
      cargandoClases={clases.cargando}
      unirse={conRecarga(clases.unirse)}
      salir={conRecarga(clases.salir)}
      misResultados={porExamen}
      verMisResultados={() => navigate(RUTAS.mis_resultados)}
      intentarIniciarExamen={(registro) => setModalConfirmarInicio({ abierto: true, registro })}
    />
  );
}

export function RutaMisResultados() {
  const navigate = useNavigate();
  const { porExamen, cargando, error } = useMisResultados();
  return (
    <VistaMisResultados
      porExamen={porExamen}
      cargando={cargando}
      error={error}
      revisar={(intentoId) => navigate(rutaRevisionPropia(intentoId))}
      irAEvaluaciones={() => navigate(RUTAS.panel_estudiante)}
    />
  );
}

/** Estudiante: revisión de uno de sus intentos. */
export function RutaRevisionPropia() {
  const { intentoId } = useParams();
  const navigate = useNavigate();
  const { revision, error } = useRevisionIntento(intentoId);
  return (
    <VistaRevisionIntento
      revision={revision}
      error={error}
      volver={() => navigate(RUTAS.mis_resultados)}
      textoVolver="Mis Resultados"
      reportar={reportarPregunta}
    />
  );
}

// ---------- Ambos roles ----------

export function RutaConfiguracion() {
  const { usuario } = useSesion();
  const { notificar, cerrarSesion } = useOutletContext();
  return <VistaConfiguracion usuario={usuario} notificar={notificar} alEliminarCuenta={cerrarSesion} />;
}

/**
 * Examen abierto. Si se entra directo por URL (o se recarga la página) no hay examen en memoria:
 * se regresa a la pantalla inicial. Así el estudiante siempre pasa por el modal de confirmación.
 */
export function RutaExamen() {
  const { id } = useParams();
  const { rol } = useSesion();
  const preguntaInicial = useLocation().state?.pregunta ?? null;
  const {
    editor, intento, modoExamenActivo,
    setModalAlertaEdicion, setModalConfirmarEliminarPregunta, setModalConfirmarReinicio,
    intentarEntregarEvaluacion, salirDelExamen,
  } = useOutletContext();

  const examen = editor.examen;
  if (!examen || String(examen.id) !== id) {
    return <Navigate to={rutaInicio(rol)} replace />;
  }

  // El estudiante recibe el examen sin la clave; al entregar, el backend la devuelve
  // y se agrega a las preguntas para marcar aciertos y errores.
  const { resultado } = intento;
  const examenMostrado = resultado
    ? {
        ...examen,
        preguntas_json: examen.preguntas_json.map((p, i) => ({
          ...p,
          respuesta_correcta: resultado.respuestas_correctas[i],
          justificacion_pedagogica: resultado.justificaciones?.[i] ?? p.justificacion_pedagogica,
          fuente: resultado.fuentes?.[i] ?? p.fuente,
        })),
      }
    : examen;

  return (
    <VistaExamen
      rol={rol}
      examenActivo={examenMostrado}
      modoEdicion={editor.modoEdicion}
      setModoEdicion={editor.setModoEdicion}
      setModalAlertaEdicion={setModalAlertaEdicion}
      examenTerminado={intento.terminado}
      calcularCalificacion={() => ({
        obtenido: resultado.intento.puntos_obtenidos,
        total: resultado.intento.puntos_totales,
      })}
      entregando={intento.enviando}
      respuestasUsuario={intento.respuestas}
      eliminarPregunta={(index) => setModalConfirmarEliminarPregunta({ abierto: true, index })}
      actualizarPregunta={editor.actualizarPregunta}
      actualizarOpcion={editor.actualizarOpcion}
      seleccionarOpcion={intento.seleccionar}
      seguridad={intento.seguridad}
      marcarSeguridad={intento.marcarSeguridad}
      valorarPregunta={editor.valorar}
      agregarPreguntaVacia={editor.agregarPregunta}
      guardarEdicionEnBackend={editor.guardar}
      intentarEntregarEvaluacion={intentarEntregarEvaluacion}
      salirDelExamen={salirDelExamen}
      modoExamenActivo={modoExamenActivo}
      reiniciarExamen={() => setModalConfirmarReinicio(true)}
      preguntaInicial={preguntaInicial}
    />
  );
}
