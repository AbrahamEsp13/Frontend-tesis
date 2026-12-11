// Rutas de la sección privada (/app).
// Las claves son los nombres de "vista" que usan Navbar, Sidebar y VistaHistorialDocente.
export const RUTAS = {
  inicio: '/app/inicio',
  comunidad: '/app/comunidad',
  nuevo: '/app/nuevo',
  historial: '/app/historial',
  banco: '/app/banco',
  clases: '/app/clases',
  formatos: '/app/formatos',
  panel_estudiante: '/app/evaluaciones',
  mis_resultados: '/app/mis-resultados',
  repaso: '/app/repaso', // 6.2
  progreso: '/app/progreso', // 6.5
  calendario: '/app/calendario', // 6.6
  perfil: '/app/perfil',
  configuracion: '/app/configuracion',
};

export const rutaExamen = (id) => `/app/examen/${id}`;
export const rutaResultados = (id) => `/app/resultados/${id}`;
/** Calificar con foto las hojas de respuestas impresas de un examen (4.10). */
export const rutaCalificarHojas = (id) => `/app/resultados/${id}/hojas`;
/** Revisión de un intento: la del estudiante (su sección) o la del docente (dentro de Resultados). */
export const rutaRevisionPropia = (intentoId) => `/app/mis-resultados/${intentoId}`;
export const rutaRevisionDocente = (examenId, intentoId) => `/app/resultados/${examenId}/intento/${intentoId}`;
/** Práctica adaptativa del estudiante ("Practicar lo que fallé"). */
export const rutaPractica = (practicaId) => `/app/practica/${practicaId}`;
/** 6.3 Guía de estudio de un examen (estudiante, o vista previa del docente). */
export const rutaGuia = (examenId) => `/app/guia/${examenId}`;
/** 6.7 Mis notas: las notas personales del estudiante en las preguntas. */
export const RUTA_NOTAS = '/app/notas';
/** 6.4 Mapa de temas débiles del estudiante en un examen. */
export const rutaTemasDebiles = (examenId) => `/app/temas/${examenId}`;

/** Pantalla inicial de cada rol. */
export const rutaInicio = (rol) => (rol === 'docente' ? RUTAS.inicio : RUTAS.panel_estudiante);

/** Nombre de la vista actual a partir de la URL (null si no corresponde a ninguna). */
export function vistaDesdeRuta(pathname) {
  const ruta = pathname.replace(/\/+$/, '');
  if (ruta.startsWith('/app/examen/')) return 'examen';
  if (ruta.startsWith('/app/resultados/')) return 'historial'; // se resalta "Historial" en el menú
  if (ruta.startsWith('/app/mis-resultados/')) return 'mis_resultados';
  if (ruta.startsWith('/app/practica/')) return 'mis_resultados'; // se resalta "Mis resultados"
  if (ruta.startsWith('/app/temas/') || ruta === RUTA_NOTAS) return 'mis_resultados';
  if (ruta.startsWith('/app/unirse/')) return 'panel_estudiante'; // 6.9
  return Object.keys(RUTAS).find((vista) => RUTAS[vista] === ruta) ?? null;
}

// Título de la pestaña de cada sección (5.2): "Historial · QuizAI".
const TITULOS = {
  inicio: 'Inicio',
  comunidad: 'Comunidad',
  nuevo: 'Crear cuestionario',
  historial: 'Historial de exámenes',
  banco: 'Banco de preguntas',
  clases: 'Clases',
  formatos: 'Formatos de impresión',
  panel_estudiante: 'Mis evaluaciones',
  mis_resultados: 'Mis resultados',
  repaso: 'Repaso',
  progreso: 'Mi progreso',
  calendario: 'Calendario',
  perfil: 'Mi perfil',
  configuracion: 'Configuración',
};

/** Nombre de la sección para el título de la pestaña a partir de la URL (null si no corresponde a ninguna). */
export function tituloDesdeRuta(pathname) {
  const ruta = pathname.replace(/\/+$/, '');
  if (ruta.startsWith('/app/examen/')) return 'Examen';
  if (/^\/app\/resultados\/[^/]+\/hojas$/.test(ruta)) return 'Calificar con foto';
  if (/^\/app\/resultados\/[^/]+\/intento\//.test(ruta)) return 'Revisión del intento';
  if (ruta.startsWith('/app/resultados/')) return 'Resultados';
  if (ruta.startsWith('/app/mis-resultados/')) return 'Revisión';
  if (ruta.startsWith('/app/practica/')) return 'Práctica';
  if (ruta.startsWith('/app/guia/')) return 'Guía de estudio';
  if (ruta.startsWith('/app/temas/')) return 'Temas débiles';
  if (ruta === RUTA_NOTAS) return 'Mis notas';
  if (ruta.startsWith('/app/unirse/')) return 'Unirte a una clase';
  return TITULOS[vistaDesdeRuta(ruta)] ?? null;
}
