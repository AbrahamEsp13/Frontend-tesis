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

/** Pantalla inicial de cada rol. */
export const rutaInicio = (rol) => (rol === 'docente' ? RUTAS.inicio : RUTAS.panel_estudiante);

/** Nombre de la vista actual a partir de la URL (null si no corresponde a ninguna). */
export function vistaDesdeRuta(pathname) {
  const ruta = pathname.replace(/\/+$/, '');
  if (ruta.startsWith('/app/examen/')) return 'examen';
  if (ruta.startsWith('/app/resultados/')) return 'historial'; // se resalta "Historial" en el menú
  if (ruta.startsWith('/app/mis-resultados/')) return 'mis_resultados';
  if (ruta.startsWith('/app/practica/')) return 'mis_resultados'; // se resalta "Mis resultados"
  return Object.keys(RUTAS).find((vista) => RUTAS[vista] === ruta) ?? null;
}
