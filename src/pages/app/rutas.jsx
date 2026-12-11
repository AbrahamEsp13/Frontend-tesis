import React, { useEffect } from 'react';
import { Navigate, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { useSesion } from '../../context/sesion';
import { RUTAS, rutaInicio, rutaResultados, rutaRevisionPropia, rutaRevisionDocente, rutaCalificarHojas, rutaGuia, rutaTemasDebiles, RUTA_NOTAS } from '../../rutas';
import { usePractica } from '../../hooks/usePractica';
import { textoRespuestasOcultas } from '../../utils/configuracion';
import { useResultados } from '../../hooks/useResultados';
import { useClases } from '../../hooks/useClases';
import { useMisResultados, useRevisionIntento } from '../../hooks/useMisResultados';
import { reportarPregunta, corregirRespuestaCorta } from '../../api/cuestionarios';

import VistaComunidad from '../../components/dashboard/VistaComunidad';
import VistaBanco from '../../components/dashboard/VistaBanco';
import { crearExamenDesdeBanco } from '../../api/banco';
import { listarCuestionarios } from '../../api/cuestionarios';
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
import VistaPractica from '../../components/dashboard/VistaPractica';
import VistaRepaso from '../../components/dashboard/VistaRepaso';
import VistaGuia from '../../components/dashboard/VistaGuia';
import VistaTemasDebiles from '../../components/dashboard/VistaTemasDebiles';
import VistaProgreso from '../../components/dashboard/VistaProgreso';
import VistaCalendario from '../../components/dashboard/VistaCalendario';
import VistaNotas from '../../components/dashboard/VistaNotas';
import VistaUnirse from '../../components/dashboard/VistaUnirse';
import { useRepaso } from '../../hooks/useRepaso';
import { useLogros } from '../../hooks/useLogros';
import VistaFormatos from '../../components/dashboard/VistaFormatos';
import VistaCalificarHojas from '../../components/dashboard/VistaCalificarHojas';
import { useFormatos } from '../../hooks/useFormatos';

import { EsqueletoPagina } from '../../components/ui/Esqueleto';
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
      verResultados={(id, seccion) => navigate(rutaResultados(id), seccion ? { state: { seccion } } : undefined)}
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
  const { setVista, abrirExamen, setModalPublicar, setModalConfirmarEliminar, notificar } = useOutletContext();
  const historial = useCargarHistorial();
  const navigate = useNavigate();
  return (
    <VistaHistorialDocente
      verResultados={(id) => navigate(rutaResultados(id))}
      listaHistorial={historial.lista}
      cargandoHistorial={historial.cargando}
      setVista={setVista}
      iniciarExamen={abrirExamen}
      despublicarCuestionario={historial.despublicar}
      abrirModalPublicar={(id) => setModalPublicar({ abierto: true, id })}
      eliminarExamen={(id) => setModalConfirmarEliminar({ abierto: true, id })}
      compartirEnComunidad={historial.compartir}
      retirarDeComunidad={historial.dejarDeCompartir}
      notificar={notificar}
      alConfigurar={() => historial.cargar()}
    />
  );
}

/** Banco de preguntas (4.9): al crear el examen se abre en el editor, como borrador. */
export function RutaBanco() {
  const { abrirExamen, historial } = useOutletContext();
  const navigate = useNavigate();
  const crear = async (datos) => {
    try {
      const { id } = await crearExamenDesdeBanco(datos);
      historial.cargar();
      const registro = (await listarCuestionarios()).find((r) => r.id === id);
      if (registro) abrirExamen(registro, { editar: true });
      else navigate(RUTAS.historial);
      return true;
    } catch (err) {
      return err.message;
    }
  };
  return <VistaBanco crear={crear} irACrear={() => navigate(RUTAS.nuevo)} />;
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
        <EsqueletoPagina texto="Cargando el examen..." />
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
      calificarHojas={() => navigate(rutaCalificarHojas(examen.id))}
    />
  );
}

/** Docente: calificar con foto las hojas de respuestas impresas (el examen, con su clave, sale del historial). */
export function RutaCalificarHojas() {
  const { id } = useParams();
  const navigate = useNavigate();
  const historial = useCargarHistorial();
  const examen = historial.lista.find((registro) => String(registro.id) === id);
  if (!examen) {
    if (historial.cargando || !historial.cargado) {
      return (
        <EsqueletoPagina texto="Cargando el examen..." />
      );
    }
    return <Navigate to={RUTAS.historial} replace />;
  }
  return <VistaCalificarHojas examen={examen} volver={() => navigate(rutaResultados(examen.id))} />;
}

/** Estudiante: práctica adaptativa ("Practicar lo que fallé"). */
export function RutaPractica() {
  const { practicaId } = useParams();
  const navigate = useNavigate();
  const { datos, error, terminar, corregirCorta } = usePractica(practicaId);
  return (
    <VistaPractica
      key={practicaId} // una práctica nueva empieza desde la primera pregunta
      datos={datos}
      error={error}
      terminar={terminar}
      corregirCorta={corregirCorta}
      volver={(intentoId) => navigate(intentoId ? rutaRevisionPropia(intentoId) : RUTAS.mis_resultados)}
    />
  );
}

/** Docente: revisión del intento de un estudiante (desde Resultados). */
export function RutaRevisionDocente() {
  const { id, intentoId } = useParams();
  const navigate = useNavigate();
  const { revision, error, actualizarIntento, recargar } = useRevisionIntento(intentoId);
  return (
    <VistaRevisionIntento
      revision={revision}
      error={error}
      corregirCorta={async (indice, puntaje) => {
        const { intento } = await corregirRespuestaCorta(intentoId, indice, { puntaje });
        actualizarIntento(intento);
      }}
      volver={() => navigate(rutaResultados(id))}
      textoVolver="Resultados del examen"
      revisiones="resolver"
      alCambiarCalificacion={recargar}
    />
  );
}

/** Docente: sus formatos de impresión (encabezados con logos y datos de la escuela). */
export function RutaFormatos() {
  const { notificar } = useOutletContext();
  const { usuario } = useSesion();
  const formatos = useFormatos();
  return <VistaFormatos {...formatos} docente={usuario?.nombre ?? ''} notificar={notificar} />;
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
      irARepaso={() => navigate(RUTAS.repaso)}
      irACalendario={() => navigate(RUTAS.calendario)}
      irAGuia={(examenId) => navigate(rutaGuia(examenId))}
      intentarIniciarExamen={(registro) => setModalConfirmarInicio({ abierto: true, registro })}
    />
  );
}

/**
 * 6.9 Enlace del QR de una clase. El docente que lo abre vuelve a su inicio con un aviso
 * (el enlace es para sus estudiantes).
 */
export function RutaUnirse() {
  const { codigo } = useParams();
  const { rol } = useSesion();
  const { notificar } = useOutletContext();
  const navigate = useNavigate();
  const esDocente = rol === 'docente';

  useEffect(() => {
    if (esDocente) notificar('Este enlace es para estudiantes', 'Tus estudiantes lo abren con su cuenta para unirse a tu clase.', 'warning');
  }, [esDocente, notificar]);

  if (esDocente) return <Navigate to={rutaInicio(rol)} replace />;
  return (
    <VistaUnirse
      key={codigo}
      codigo={codigo}
      notificar={notificar}
      alUnirse={() => navigate(RUTAS.panel_estudiante, { replace: true })}
      irAEvaluaciones={() => navigate(RUTAS.panel_estudiante, { replace: true })}
    />
  );
}

/** Estudiante: repaso espaciado de lo que falló (6.2). */
export function RutaRepaso() {
  const navigate = useNavigate();
  const repaso = useRepaso();
  return <VistaRepaso {...repaso} irAEvaluaciones={() => navigate(RUTAS.panel_estudiante)} irAProgreso={() => navigate(RUTAS.progreso)} />;
}

/** 6.3 Guía de estudio: el estudiante (si el docente la activó) o el docente (vista previa). */
export function RutaGuia() {
  const { id } = useParams();
  const { rol } = useSesion();
  const navigate = useNavigate();
  const esDocente = rol === 'docente';
  return (
    <VistaGuia
      key={id}
      examenId={id}
      esDocente={esDocente}
      volver={() => navigate(esDocente ? RUTAS.historial : RUTAS.panel_estudiante)}
      textoVolver={esDocente ? 'Historial de exámenes' : 'Mis evaluaciones'}
    />
  );
}

/** 6.4 Estudiante: mapa de temas débiles de un examen. */
export function RutaTemasDebiles() {
  const { id } = useParams();
  const navigate = useNavigate();
  return (
    <VistaTemasDebiles
      key={id}
      examenId={id}
      volver={() => navigate(RUTAS.mis_resultados)}
      textoVolver="Mis Resultados"
      revisar={(intentoId) => navigate(rutaRevisionPropia(intentoId))}
      irAGuia={() => navigate(rutaGuia(id))}
    />
  );
}

/** 6.7 Estudiante: todas sus notas personales. */
export function RutaNotas() {
  const navigate = useNavigate();
  return <VistaNotas volver={() => navigate(RUTAS.mis_resultados)} revisar={(intentoId) => navigate(rutaRevisionPropia(intentoId))} />;
}

/** 6.6 Estudiante: calendario de pendientes (vista de semana). */
export function RutaCalendario() {
  const { setModalConfirmarInicio } = useOutletContext();
  const historial = useCargarHistorial();
  const { porExamen, cargando } = useMisResultados();
  const navigate = useNavigate();
  return (
    <VistaCalendario
      lista={historial.lista}
      porExamen={porExamen}
      cargando={historial.cargando || cargando}
      iniciar={(registro) => setModalConfirmarInicio({ abierto: true, registro })}
      irAEvaluaciones={() => navigate(RUTAS.panel_estudiante)}
    />
  );
}

/** 6.5 Estudiante: panel de progreso por materia. */
export function RutaProgreso() {
  const navigate = useNavigate();
  const { intentos, cargando, error } = useMisResultados();
  const { logros } = useLogros(); // 6.12
  return (
    <VistaProgreso
      logros={logros}
      irATemas={(examenId) => navigate(rutaTemasDebiles(examenId))}
      intentos={intentos}
      cargando={cargando}
      error={error}
      revisar={(intentoId) => navigate(rutaRevisionPropia(intentoId))}
      irAEvaluaciones={() => navigate(RUTAS.panel_estudiante)}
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
      verTemas={(examenId) => navigate(rutaTemasDebiles(examenId))}
      verNotas={() => navigate(RUTA_NOTAS)}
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
      practicar
      tutor
      notas
      revisiones="pedir"
      verTemas={(examenId) => navigate(rutaTemasDebiles(examenId))}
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
  const navigate = useNavigate();
  const {
    editor, intento, modoExamenActivo,
    setModalAlertaEdicion, setModalConfirmarEliminarPregunta, setModalConfirmarReinicio,
    intentarEntregarEvaluacion, salirDelExamen, entregarPorTiempo, notificar,
  } = useOutletContext();

  const examen = editor.examen;
  if (!examen || String(examen.id) !== id) {
    return <Navigate to={rutaInicio(rol)} replace />;
  }

  // El estudiante recibe el examen sin la clave; al entregar, el backend la devuelve
  // y se agrega a las preguntas para marcar aciertos y errores.
  const { resultado } = intento;
  // Sin respuestas visibles (4.1) el backend no envía la clave: solo se muestra la calificación
  const correccionVisible = !resultado || resultado.respuestas_visibles !== false;
  const examenMostrado = resultado && correccionVisible
    ? {
        ...examen,
        // La corrección viene en el orden original; cada pregunta mostrada sabe su índice original (2.6)
        preguntas_json: examen.preguntas_json.map((p, i) => {
          const original = p.indice_original ?? i;
          return {
            ...p,
            // 4.2: cómo se calificó la respuesta corta (la IA o el docente)
            calificacion_corta: resultado.intento?.respuestas_cortas?.[String(original)],
            respuesta_correcta: resultado.respuestas_correctas[original],
            justificacion_pedagogica: resultado.justificaciones?.[original] ?? p.justificacion_pedagogica,
            fuente: resultado.fuentes?.[original] ?? p.fuente,
          };
        }),
      }
    : examen;

  return (
    <VistaExamen
      key={intento.inicio?.inicio_id ?? 'examen'} // un inicio nuevo empieza con el reloj en cero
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
      reemplazarPregunta={editor.reemplazarPregunta}
      seleccionarOpcion={intento.seleccionar}
      seguridad={intento.seguridad}
      marcarSeguridad={intento.marcarSeguridad}
      valorarPregunta={editor.valorar}
      adoptarVariantes={editor.adoptarVariantes}
      notificar={notificar}
      agregarPreguntaVacia={editor.agregarPregunta}
      moverPregunta={editor.moverPregunta}
      duplicarPregunta={editor.duplicarPregunta}
      deshacer={editor.deshacerCambio}
      claveMarcas={intento.inicio?.inicio_id ?? null}
      ajustes={intento.inicio?.ajustes ?? null} // 6.10
      ultimoCambio={editor.ultimoCambio}
      guardarEdicionEnBackend={editor.guardar}
      intentarEntregarEvaluacion={intentarEntregarEvaluacion}
      salirDelExamen={salirDelExamen}
      modoExamenActivo={modoExamenActivo}
      reiniciarExamen={() => setModalConfirmarReinicio(true)}
      revisarIntento={resultado?.intento?.id ? () => navigate(rutaRevisionPropia(resultado.intento.id)) : undefined}
      intentoId={correccionVisible ? resultado?.intento?.id : undefined}
      segundosLimite={intento.inicio?.segundos_restantes ?? null}
      entregarPorTiempo={entregarPorTiempo}
      correccionVisible={correccionVisible}
      textoSinCorreccion={textoRespuestasOcultas(resultado?.configuracion)}
      fueraDeTiempo={!!resultado?.intento?.fuera_de_tiempo}
      estadoGuardado={intento.estadoGuardado}
      preguntaInicial={preguntaInicial}
    />
  );
}
