import React, { Suspense, useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useLocation, useBlocker, Navigate, Outlet } from 'react-router-dom';
import { useSesion } from '../context/sesion';
import { RUTAS, rutaExamen, rutaResultados, rutaRevisionPropia, vistaDesdeRuta, tituloDesdeRuta } from '../rutas';
import { useTituloPagina } from '../hooks/useTituloPagina';

// --- LÓGICA (hooks y utilidades) ---
import { useHistorial } from '../hooks/useHistorial';
import { useEditorExamen } from '../hooks/useEditorExamen';
import { useIntentoExamen } from '../hooks/useIntentoExamen';
import { useGenerador } from '../hooks/useGenerador';
import { useNotificaciones } from '../hooks/useNotificaciones';
import { todasRespondidas } from '../utils/calificar';
import { iniciarIntento } from '../api/cuestionarios';
import { formatearFechaLimite, textoRespuestasOcultas } from '../utils/configuracion';

// --- COMPONENTES ---
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import { guardarMenuContraido, menuContraidoGuardado } from '../utils/menuLateral';
import { esRutaUnirse, recordarUnionPendiente } from '../utils/unirse';
import { minutosConExtra } from '../utils/ajustes';
import Dialogo from '../components/ui/Dialogo';
import Avisos from '../components/ui/Avisos';
import ModalPublicar from '../components/dashboard/ModalPublicar';
import { EsqueletoPagina } from '../components/ui/Esqueleto';
import { cargarVistaExamen } from '../pages/app/pantallas';

/**
 * Estructura de la sección privada (/app): Navbar + Sidebar + modales + <Outlet>.
 * Mantiene el estado compartido entre rutas (historial, examen abierto, borrador del generador)
 * y lo pasa a cada ruta con el contexto del Outlet (ver pages/app/rutas.jsx).
 */
/** Antes de iniciar: tiempo, intentos, cierre y cuándo verá las respuestas (4.1). Nada si no hay límites. */
function CondicionesExamen({ registro }) {
  const config = registro?.configuracion;
  const estado = registro?.mi_estado;
  if (!config) return null;
  const condiciones = [];
  if (estado?.en_curso) {
    condiciones.push({ icono: 'history', texto: 'Ya iniciaste esta evaluación: la retomarás con el tiempo que te queda.' });
  } else if (config.intentos_maximos) {
    const restantes = estado?.intentos_restantes ?? config.intentos_maximos;
    condiciones.push({ icono: 'replay', texto: `Al comenzar usarás 1 de tus ${restantes} ${restantes === 1 ? 'intento restante' : 'intentos restantes'}, aunque no la entregues.` });
  }
  if (config.tiempo_limite) {
    // 6.10: con el tiempo extra que le asignó su docente
    const extra = registro.mis_ajustes?.tiempo_extra > 0 ? ` (incluye tu tiempo extra de +${registro.mis_ajustes.tiempo_extra} %)` : '';
    condiciones.push({ icono: 'timer', texto: `Tendrás ${minutosConExtra(config.tiempo_limite, registro.mis_ajustes)} minutos${extra}. Al terminarse el tiempo, se entregará automáticamente.` });
  }
  if (config.fecha_limite) {
    condiciones.push({ icono: 'event', texto: `Cierra el ${formatearFechaLimite(config.fecha_limite)}.` });
  }
  if (config.mostrar_respuestas && config.mostrar_respuestas !== 'al_entregar') {
    condiciones.push({ icono: 'visibility_off', texto: textoRespuestasOcultas(config) });
  }
  if (!condiciones.length) return null;
  return (
    <ul className="text-left space-y-2 mb-6">
      {condiciones.map((c) => (
        <li key={c.icono} className="flex items-start gap-2 text-gray-700 dark:text-gray-200">
          <span className="material-symbols-outlined text-marca-600 dark:text-marca-400 text-[20px]" aria-hidden="true">{c.icono}</span>
          <span>{c.texto}</span>
        </li>
      ))}
    </ul>
  );
}

function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  // --- SESIÓN (compartida por toda la app) ---
  const { usuario, rol, creditos, cerrarSesion: terminarSesion } = useSesion();

  // --- NAVEGACIÓN ---
  // Navbar, Sidebar y VistaHistorialDocente trabajan con nombres de vista; aquí se traducen a URLs.
  const vista = vistaDesdeRuta(location.pathname);
  useTituloPagina(tituloDesdeRuta(location.pathname));
  const setVista = useCallback((nombre) => navigate(RUTAS[nombre]), [navigate]);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false); // menú de secciones en el celular
  const [menuContraido, setMenuContraido] = useState(menuContraidoGuardado); // menú lateral solo con íconos
  const alternarMenuContraido = useCallback(() => setMenuContraido((c) => !c), []);
  useEffect(() => { guardarMenuContraido(menuContraido); }, [menuContraido]);
  const cerrarMenuMovil = useCallback(() => setMenuMovilAbierto(false), []);

  // --- MODALES ---
  const [modalInfo, setModalInfo] = useState({ abierto: false, titulo: '', mensaje: '', tipo: 'exito' });
  const [modalPublicar, setModalPublicar] = useState({ abierto: false, id: null });
  const [modalConfirmarEliminar, setModalConfirmarEliminar] = useState({ abierto: false, id: null });
  const [modalConfirmarEliminarPregunta, setModalConfirmarEliminarPregunta] = useState({ abierto: false, index: null });
  const [modalAlertaEdicion, setModalAlertaEdicion] = useState(false);
  const [modalConfirmarInicio, setModalConfirmarInicio] = useState({ abierto: false, registro: null });
  const [modalAdvertenciaSalida, setModalAdvertenciaSalida] = useState(false);
  const [modalConfirmarEntrega, setModalConfirmarEntrega] = useState(false);
  const [marcadasAlEntregar, setMarcadasAlEntregar] = useState(0);
  const [modalConfirmarReinicio, setModalConfirmarReinicio] = useState(false);

  // 5.9: los avisos de éxito salen en una esquina y se cierran solos (components/ui/Avisos)
  const [avisos, setAvisos] = useState([]);
  const siguienteAviso = useRef(0);
  const cerrarAviso = useCallback((id) => setAvisos((lista) => lista.filter((a) => a.id !== id)), []);

  /** Avisa al usuario. tipo: 'exito' (en una esquina, sin interrumpir) | 'error' | 'warning' (en ventana). */
  const notificar = useCallback((titulo, mensaje, tipo = 'exito') => {
    if (tipo === 'exito') {
      siguienteAviso.current += 1;
      const id = siguienteAviso.current;
      setAvisos((lista) => [...lista.filter((a) => a.titulo !== titulo || a.mensaje !== mensaje), { id, titulo, mensaje }].slice(-3));
      return;
    }
    setModalInfo({ abierto: true, titulo, mensaje, tipo });
  }, []);

  // --- LÓGICA (hooks) ---
  const historial = useHistorial({ usuarioId: usuario?.id, notificar });
  const editor = useEditorExamen({ notificar, onGuardado: historial.cargar });
  const intento = useIntentoExamen();
  const generador = useGenerador({ notificar, onGenerado: () => navigate(RUTAS.historial) });

  const examenActivo = editor.examen;
  const modoExamenActivo = vista === 'examen' && !!examenActivo && !intento.terminado && rol === 'estudiante';

  // --- NOTIFICACIONES (4.8) ---
  // Durante un examen no se consulta (la barra superior tampoco las muestra).
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);
  const notificaciones = useNotificaciones({
    activo: !!usuario && !modoExamenActivo,
    // Al estudiante le llegó un examen nuevo: que ya aparezca en su lista
    alLlegarNuevas: (nuevas) => {
      if (rol === 'estudiante' && nuevas.some((n) => n.tipo === 'nuevo_examen')) historial.cargar({ silencioso: true });
    },
  });

  // Al cambiar de pantalla se actualizan: abrir los resultados de un examen, o iniciarlo, las marca leídas
  const rutaAnterior = useRef(location.pathname);
  const recargarNotificaciones = notificaciones.cargar;
  useEffect(() => {
    if (rutaAnterior.current === location.pathname) return;
    rutaAnterior.current = location.pathname;
    if (!modoExamenActivo) recargarNotificaciones();
  }, [location.pathname, modoExamenActivo, recargarNotificaciones]);

  const abrirNotificacion = (n) => {
    setNotificacionesAbiertas(false);
    notificaciones.marcarLeida(n.id);
    if (n.tipo === 'entregas') {
      navigate(rutaResultados(n.cuestionario_id));
    } else if (n.tipo === 'revision_pedida') { // 6.8
      navigate(rutaResultados(n.cuestionario_id), { state: { seccion: 'revisiones' } });
    } else if (n.tipo === 'revision_resuelta') {
      navigate(n.revision?.intento_id ? rutaRevisionPropia(n.revision.intento_id) : RUTAS.mis_resultados);
    } else {
      historial.cargar({ silencioso: true });
      navigate(RUTAS.panel_estudiante, { state: { examen: n.cuestionario_id } });
    }
  };

  // --- PROTECCIÓN DEL EXAMEN ---
  // Si el estudiante intenta salir a mitad del examen (botón Atrás, enlaces, etc.)
  // la navegación se detiene y aparece el modal "¡Alto ahí!".
  const saliendoDelExamen = useRef(false);
  const bloqueo = useBlocker(({ currentLocation, nextLocation }) =>
    modoExamenActivo && !saliendoDelExamen.current && currentLocation.pathname !== nextLocation.pathname
  );
  const salidaBloqueada = bloqueo.state === 'blocked';

  const cerrarSesion = () => {
    navigate('/');
    terminarSesion();
    editor.cerrar();
    setMenuUsuarioAbierto(false);
  };

  // --- HISTORIAL (DOCENTE) ---
  const confirmarPublicacion = (claseIds) => {
    const id = modalPublicar.id;
    setModalPublicar({ abierto: false, id: null });
    historial.publicar(id, claseIds);
  };

  const confirmarEliminacionExamen = () => {
    const id = modalConfirmarEliminar.id;
    setModalConfirmarEliminar({ abierto: false, id: null });
    historial.eliminar(id);
  };

  const clonarDesdeComunidad = async (cuestionario) => {
    if (await historial.clonar(cuestionario)) navigate(RUTAS.historial);
  };

  // --- EDICIÓN (DOCENTE) ---
  const confirmarEliminarPregunta = () => {
    editor.eliminarPregunta(modalConfirmarEliminarPregunta.index);
    setModalConfirmarEliminarPregunta({ abierto: false, index: null });
  };

  // --- ABRIR Y CERRAR UN EXAMEN ---
  /**
   * Abre un examen. Opciones (docente, p. ej. desde Resultados):
   * - pregunta: índice al que se desplaza la vista;
   * - editar: entra directo al modo edición si el examen no está publicado.
   * - inicio: (estudiante) el inicio que registró el servidor; trae el tiempo que le queda.
   */
  const abrirExamen = (registro, { pregunta = null, editar = false, inicio = null } = {}) => {
    saliendoDelExamen.current = false;
    editor.abrir(registro);
    if (editar && !registro.publicado) editor.setModoEdicion(true);
    intento.reiniciar(inicio, registro.preguntas_json);
    navigate(rutaExamen(registro.id), { state: pregunta == null ? null : { pregunta } });
  };

  // El servidor registra el inicio (4.1): mide el tiempo y consume un intento. Si el estudiante
  // ya tenía uno en curso (p. ej. recargó la página), lo retoma con el tiempo que le queda.
  const [iniciando, setIniciando] = useState(false);
  // La pantalla del examen se descarga desde antes, para que al comenzar ya esté lista
  useEffect(() => { if (rol === 'estudiante') cargarVistaExamen().catch(() => {}); }, [rol]);
  const confirmarInicioExamen = async () => {
    const registro = modalConfirmarInicio.registro;
    setIniciando(true);
    try {
      // Antes de registrar el inicio: si la pantalla no se puede descargar, no se gasta un intento ni corre el tiempo
      await cargarVistaExamen().catch(() => {
        throw new Error('No se pudo descargar la pantalla del examen y no se usó ningún intento. Revisa tu conexión, recarga la página e inténtalo de nuevo.');
      });
      const inicio = await iniciarIntento(registro.id);
      setModalConfirmarInicio({ abierto: false, registro: null });
      // El examen de este intento viene del servidor: sin clave y, si se baraja, en su orden (2.6)
      abrirExamen({ ...registro, preguntas_json: inicio.preguntas_json ?? registro.preguntas_json }, { inicio });
      if (inicio.reanudado) {
        notificar(
          'Retomaste tu evaluación',
          inicio.borrador
            ? 'Recuperamos las respuestas que llevabas. Ten en cuenta que el tiempo siguió corriendo mientras no estabas.'
            : 'Ya la habías iniciado: el tiempo siguió corriendo desde entonces.',
          'warning',
        );
      }
    } catch (err) {
      setModalConfirmarInicio({ abierto: false, registro: null });
      notificar('No puedes iniciar esta evaluación', err.message, 'error');
      historial.cargar(); // el estado del examen (intentos, cierre) cambió
    } finally {
      setIniciando(false);
    }
  };

  // El examen se queda en memoria al salir: la ruta ya no lo muestra y se reemplaza al abrir otro.
  const salirDelExamen = () => {
    saliendoDelExamen.current = true; // esta salida es intencional: no la bloquees
    setModalAdvertenciaSalida(false);
    navigate(rol === 'docente' ? RUTAS.historial : RUTAS.panel_estudiante);
  };

  const intentarSalirExamen = () => {
    if (intento.terminado) salirDelExamen();
    else setModalAdvertenciaSalida(true);
  };

  const confirmarSalida = () => {
    if (salidaBloqueada) {
      // Iba a otra parte (p. ej. botón Atrás): lo dejamos continuar
      saliendoDelExamen.current = true;
      setModalAdvertenciaSalida(false);
      bloqueo.proceed();
    } else {
      salirDelExamen();
    }
  };

  const cancelarSalida = () => {
    setModalAdvertenciaSalida(false);
    if (salidaBloqueada) bloqueo.reset();
  };

  // --- INTENTO (ESTUDIANTE) ---
  /** marcadas (5.12): cuántas preguntas dejó marcadas para revisar; se le recuerda antes de entregar. */
  const intentarEntregarEvaluacion = (marcadas = 0) => {
    if (!todasRespondidas(examenActivo.preguntas_json, intento.respuestas)) {
      notificar('Evaluación Incompleta', 'Por favor responde todas las preguntas antes de entregar tu examen.', 'warning');
      return;
    }
    setMarcadasAlEntregar(Number.isInteger(marcadas) ? marcadas : 0);
    setModalConfirmarEntrega(true);
  };

  const confirmarEntregaExamen = async () => {
    setModalConfirmarEntrega(false);
    try {
      await intento.entregar(examenActivo);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      notificar('No se pudo entregar', `${err.message} Tus respuestas siguen aquí: intenta entregar de nuevo.`, 'error');
    }
  };

  // Reintentar es un inicio nuevo: el servidor valida intentos y fecha límite
  const confirmarReinicio = async () => {
    setModalConfirmarReinicio(false);
    try {
      const inicio = await iniciarIntento(examenActivo.id);
      const examen = { ...examenActivo, preguntas_json: inicio.preguntas_json ?? examenActivo.preguntas_json };
      editor.abrir(examen); // un intento nuevo puede traer otro orden (2.6)
      intento.reiniciar(inicio, examen.preguntas_json);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      notificar('No puedes reintentar', err.message, 'error');
    }
  };

  // Se acabó el tiempo: se entrega lo que haya, sin pedir confirmación ni exigir todas las respuestas
  const entregarPorTiempo = async () => {
    setModalConfirmarEntrega(false);
    try {
      await intento.entregar(examenActivo);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notificar('Se acabó el tiempo', 'Tu evaluación se entregó automáticamente con las respuestas que tenías.', 'warning');
    } catch (err) {
      notificar('No se pudo entregar', `${err.message} Intenta entregar de nuevo.`, 'error');
    }
  };

  // ==========================================
  // RENDERIZADO
  // ==========================================

  // Sin sesión no hay nada que mostrar: de vuelta a la página de inicio para iniciar sesión
  if (!usuario) {
    // 6.9: el enlace del QR de una clase se retoma después de iniciar sesión
    if (esRutaUnirse(location.pathname)) {
      recordarUnionPendiente(location.pathname);
      return <Navigate to="/?entrar=1" replace />;
    }
    return <Navigate to="/" replace />;
  }

  // Lo que cada ruta necesita del layout (se lee con useOutletContext)
  const contextoRutas = {
    setVista, notificar, cerrarSesion, historial, editor, intento, generador, modoExamenActivo,
    abrirExamen, salirDelExamen, clonarDesdeComunidad, intentarEntregarEvaluacion, entregarPorTiempo,
    setModalPublicar, setModalConfirmarEliminar, setModalConfirmarEliminarPregunta,
    setModalAlertaEdicion, setModalConfirmarInicio, setModalConfirmarReinicio,
  };

  return (
    <div className={`min-h-screen ${modoExamenActivo ? 'bg-white dark:bg-gray-900' : 'bg-[#f8f9fa] dark:bg-gray-900'} flex flex-col font-sans text-gray-800 dark:text-gray-100 relative transition-colors duration-300`}>

      {/* ========================================== */}
      {/* ZONA DE MODALES (DOCENTE Y GENERAL)        */}
      {/* ========================================== */}

      <Avisos avisos={avisos} cerrar={cerrarAviso} />

      <Dialogo
        abierto={modalInfo.abierto}
        icono={modalInfo.tipo === 'error' ? 'error' : 'warning'}
        color={modalInfo.tipo === 'error' ? 'red' : 'yellow'}
        titulo={modalInfo.titulo}
        textoConfirmar="Entendido"
        onConfirmar={() => setModalInfo({ abierto: false, titulo: '', mensaje: '', tipo: 'exito' })}
      >
        {modalInfo.mensaje}
      </Dialogo>

      <Dialogo
        abierto={modalConfirmarEliminar.abierto}
        icono="delete_forever"
        color="red"
        ancho="md"
        titulo="¿Eliminar Examen?"
        textoConfirmar="Sí, Eliminar"
        onConfirmar={confirmarEliminacionExamen}
        onCancelar={() => setModalConfirmarEliminar({ abierto: false, id: null })}
      >
        Esta acción borrará el examen para siempre de tu historial. <strong className="text-gray-700 dark:text-gray-200">No se puede deshacer.</strong>
      </Dialogo>

      <Dialogo
        abierto={modalConfirmarEliminarPregunta.abierto}
        icono="remove_selection"
        color="red"
        titulo="¿Borrar Pregunta?"
        textoConfirmar="Borrar"
        onConfirmar={confirmarEliminarPregunta}
        onCancelar={() => setModalConfirmarEliminarPregunta({ abierto: false, index: null })}
      >
        Esta pregunta será removida del cuestionario actual.
      </Dialogo>

      {modalPublicar.abierto && (
        <ModalPublicar
          cuestionarioId={modalPublicar.id}
          onPublicar={confirmarPublicacion}
          onCancelar={() => setModalPublicar({ abierto: false, id: null })}
        />
      )}

      <Dialogo
        abierto={modalAlertaEdicion}
        icono="lock"
        color="yellow"
        titulo="Examen Bloqueado"
        textoConfirmar="Entendido"
        onConfirmar={() => setModalAlertaEdicion(false)}
      >
        No puedes editar un cuestionario que ya está publicado. Para hacer cambios, primero debes <strong className="text-gray-700 dark:text-gray-200">Ocultarlo</strong> desde tu Historial.
      </Dialogo>

      {/* ========================================== */}
      {/* ZONA DE MODALES (ESTUDIANTE)               */}
      {/* ========================================== */}

      <Dialogo
        abierto={modalConfirmarInicio.abierto && !!modalConfirmarInicio.registro}
        icono="play_circle"
        color="blue"
        variante="destacado"
        ancho="lg"
        titulo="¿Comenzar Evaluación?"
        textoConfirmar={iniciando ? 'Iniciando...' : 'Sí, Comenzar'}
        onConfirmar={iniciando ? undefined : confirmarInicioExamen}
        onCancelar={() => setModalConfirmarInicio({ abierto: false, registro: null })}
      >
        <p className="text-gray-600 dark:text-gray-300 text-base mb-3">Has seleccionado el examen:</p>
        <div className="bg-marca-50 dark:bg-marca-900/30 border border-marca-100 dark:border-marca-800 text-marca-800 dark:text-marca-200 font-bold p-4 rounded-xl text-lg mb-8 flex items-center justify-center gap-2">
          <span className="material-symbols-outlined">description</span> {modalConfirmarInicio.registro?.nombre_examen || modalConfirmarInicio.registro?.nombre_documento}
        </div>
        <CondicionesExamen registro={modalConfirmarInicio.registro} />
        <p className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800/50 dark:text-yellow-100 flex items-start gap-2 text-left">
          <span className="material-symbols-outlined text-yellow-600 text-[20px]">info</span> Asegúrate de tener una conexión estable y tiempo suficiente. Una vez iniciado, el intento se registrará y no podrás pausarlo.
        </p>
      </Dialogo>

      <Dialogo
        abierto={modalAdvertenciaSalida || salidaBloqueada}
        icono="warning"
        color="red"
        variante="alerta"
        ancho="md"
        overlayFuerte
        titulo="¡Alto ahí!"
        textoCancelar="No, Volver al Examen"
        onCancelar={cancelarSalida}
        textoConfirmar="Sí, Salir"
        onConfirmar={confirmarSalida}
      >
        Tus respuestas se guardan solas y podrás <strong className="text-gray-800 dark:text-gray-100">retomar la evaluación</strong> desde tus evaluaciones,
        pero <strong className="text-red-700 dark:text-red-400">no está entregada</strong>
        {intento.inicio?.segundos_restantes != null ? ' y el tiempo sigue corriendo mientras no estés' : ''}. ¿Quieres salir?
      </Dialogo>

      <Dialogo
        abierto={modalConfirmarEntrega}
        icono="send"
        color="green"
        variante="destacado"
        ancho="md"
        titulo="¿Entregar Evaluación?"
        textoConfirmar="Sí, Entregar"
        onConfirmar={confirmarEntregaExamen}
        onCancelar={() => setModalConfirmarEntrega(false)}
      >
        {marcadasAlEntregar > 0 && (
          <span className="flex items-start justify-center gap-1.5 mb-3 font-bold text-amber-800 dark:text-amber-300">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">flag</span>
            {marcadasAlEntregar === 1 ? 'Dejaste 1 pregunta marcada para revisar.' : `Dejaste ${marcadasAlEntregar} preguntas marcadas para revisar.`}
          </span>
        )}
        Una vez que entregues, el examen será calificado automáticamente y <strong className="text-gray-700 dark:text-gray-200">no podrás cambiar tus respuestas</strong>.
      </Dialogo>

      <Dialogo
        abierto={modalConfirmarReinicio}
        icono="replay"
        color="yellow"
        titulo="¿Intentar de nuevo?"
        textoConfirmar="Reintentar"
        onConfirmar={confirmarReinicio}
        onCancelar={() => setModalConfirmarReinicio(false)}
      >
        Tu intento anterior queda registrado y empezarás uno nuevo desde cero.
      </Dialogo>

      {/* ========================================== */}
      {/* NAVBAR SUPERIOR                            */}
      {/* ========================================== */}
      <Navbar
        rol={rol}
        usuario={usuario}
        setVista={setVista}
        modoExamenActivo={modoExamenActivo}
        intentarSalirExamen={intentarSalirExamen}
        menuUsuarioAbierto={menuUsuarioAbierto}
        setMenuUsuarioAbierto={setMenuUsuarioAbierto}
        cerrarSesion={cerrarSesion}
        abrirMenuMovil={() => setMenuMovilAbierto(true)}
        notificaciones={notificaciones}
        notificacionesAbiertas={notificacionesAbiertas}
        setNotificacionesAbiertas={setNotificacionesAbiertas}
        abrirNotificacion={abrirNotificacion}
      />

      {/* --- CONTENEDOR PRINCIPAL --- */}
      <div className={`flex flex-1 overflow-hidden mt-16 ${modoExamenActivo ? 'justify-center' : ''}`}>

        {/* ========================================== */}
        {/* SIDEBAR LATERAL IZQUIERDO                  */}
        {/* ========================================== */}
        <Sidebar
          rol={rol}
          vista={vista}
          setVista={setVista}
          modoExamenActivo={modoExamenActivo}
          creditos={creditos}
          abiertoMovil={menuMovilAbierto}
          cerrarMovil={cerrarMenuMovil}
          contraido={menuContraido}
          alternarContraido={alternarMenuContraido}
        />

        <main className={`${modoExamenActivo ? 'ml-0 max-w-4xl' : menuContraido ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64'} flex-1 overflow-y-auto p-4 sm:p-8 bg-[#f8f9fa] dark:bg-gray-900 min-h-[calc(100vh-64px)] transition-all duration-300`}>
          <div className={`${modoExamenActivo ? 'w-full' : 'max-w-6xl'} mx-auto`}>
            {/* La vista de la ruta actual (ver pages/app/rutas.jsx) */}
            {/* key: al cambiar de pantalla se ve el esqueleto de inmediato, no la anterior hasta que descargue la nueva */}
            <Suspense key={location.pathname} fallback={<EsqueletoPagina texto="Cargando la pantalla..." />}>
              <Outlet context={contextoRutas} />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
