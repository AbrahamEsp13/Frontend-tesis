import React, { useEffect } from 'react';

const OPCIONES = {
  docente: [
    { vista: 'inicio', icono: 'home', texto: 'Inicio' },
    { vista: 'nuevo', icono: 'add_circle', texto: 'Crear Cuestionario' },
    { vista: 'historial', icono: 'quiz', texto: 'Historial de Exámenes' },
    { vista: 'banco', icono: 'inventory_2', texto: 'Banco de preguntas' },
    { vista: 'clases', icono: 'school', texto: 'Clases' },
    { vista: 'formatos', icono: 'print', texto: 'Formatos de impresión' },
    { vista: 'comunidad', icono: 'groups', texto: 'Comunidad' },
  ],
  estudiante: [
    { vista: 'panel_estudiante', icono: 'school', texto: 'Mis Evaluaciones' },
    { vista: 'mis_resultados', icono: 'grading', texto: 'Mis Resultados' },
  ],
};

function Contenido({ rol, vista, ir, creditos }) {
  return (
    <>
      <nav className="flex flex-col gap-1 mt-4" aria-label="Secciones">
        {(OPCIONES[rol] || OPCIONES.estudiante).map((op) => {
          const activa = vista === op.vista;
          return (
            <button
              key={op.vista}
              onClick={() => ir(op.vista)}
              aria-current={activa ? 'page' : undefined}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${activa
                ? 'bg-white dark:bg-gray-800 text-blue-700 dark:text-blue-300 shadow-sm font-bold'
                : 'bg-transparent text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800'}`}
            >
              <span className="material-symbols-outlined">{op.icono}</span> {op.texto}
            </button>
          );
        })}
      </nav>

      {/* Créditos (solo docentes) */}
      {rol === 'docente' && (
        <div className="mb-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-4 text-center shadow-sm">
          <span className="material-symbols-outlined text-blue-500 mb-1 text-3xl">generating_tokens</span>
          <p className="text-sm text-blue-800 dark:text-blue-300 font-bold uppercase tracking-wide">Créditos IA</p>
          <p className="text-3xl font-black text-blue-600 dark:text-blue-400 mt-1">{creditos}</p>
        </div>
      )}
    </>
  );
}

/**
 * Menú de secciones. En pantallas medianas o más es una barra fija a la izquierda;
 * en el celular es un panel que se abre con el botón de menú de la barra superior.
 */
function Sidebar({ rol, vista, setVista, modoExamenActivo, creditos, abiertoMovil = false, cerrarMovil = () => {} }) {
  // Escape cierra el panel del celular
  useEffect(() => {
    if (!abiertoMovil) return undefined;
    const alPresionar = (e) => { if (e.key === 'Escape') cerrarMovil(); };
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [abiertoMovil, cerrarMovil]);

  // En el examen no hay menú
  if (modoExamenActivo) return null;

  const ir = (destino) => {
    setVista(destino);
    cerrarMovil();
  };

  return (
    <>
      <aside className="fixed left-0 top-16 bottom-0 w-64 bg-gray-50 dark:bg-gray-950 p-4 flex-col justify-between z-40 border-r border-gray-200 dark:border-gray-800 hidden md:flex">
        <Contenido rol={rol} vista={vista} ir={ir} creditos={creditos} />
      </aside>

      {abiertoMovil && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <button type="button" aria-label="Cerrar menú" onClick={cerrarMovil} className="absolute inset-0 w-full h-full bg-gray-900/50 backdrop-blur-sm border-none cursor-default" />
          <div className="absolute left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-gray-50 dark:bg-gray-950 p-4 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-extrabold text-blue-700 dark:text-blue-400 tracking-tight">QuizAI</span>
                <button type="button" onClick={cerrarMovil} aria-label="Cerrar menú" className="w-11 h-11 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 bg-transparent border-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between">
              <Contenido rol={rol} vista={vista} ir={ir} creditos={creditos} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Sidebar;
