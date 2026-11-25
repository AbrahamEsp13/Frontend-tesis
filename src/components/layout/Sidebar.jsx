import React from 'react';

function Sidebar({ rol, vista, setVista, modoExamenActivo, creditos }) {
  // Si estamos en modo examen, la barra no debe existir
  if (modoExamenActivo) return null;

  return (
    <aside className="fixed left-0 top-16 bottom-0 w-64 bg-gray-50 p-4 flex flex-col justify-between z-40 border-r border-gray-200 hidden md:flex">
      
      {/* SECCIÓN SUPERIOR: BOTONES */}
      <div className="flex flex-col gap-1 mt-4">
        {rol === 'docente' ? (
          <>
            <button onClick={() => setVista('inicio')} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none ${vista === 'inicio' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'bg-transparent text-gray-600 hover:bg-gray-200'}`}>
              <span className="material-symbols-outlined">home</span> Inicio
            </button>
            <button onClick={() => setVista('nuevo')} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none ${vista === 'nuevo' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'bg-transparent text-gray-600 hover:bg-gray-200'}`}>
              <span className="material-symbols-outlined">add_circle</span> Crear Cuestionario
            </button>
            <button onClick={() => setVista('historial')} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none ${vista === 'historial' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'bg-transparent text-gray-600 hover:bg-gray-200'}`}>
              <span className="material-symbols-outlined">quiz</span> Historial de Exámenes
            </button>
            <button onClick={() => setVista('clases')} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none ${vista === 'clases' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'bg-transparent text-gray-600 hover:bg-gray-200'}`}>
              <span className="material-symbols-outlined">school</span> Clases
            </button>
            <button onClick={() => setVista('comunidad')} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none ${vista === 'comunidad' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'bg-transparent text-gray-600 hover:bg-gray-200'}`}>
              <span className="material-symbols-outlined">groups</span> Comunidad
            </button>
          </>
        ) : (
          <>
            <button onClick={() => setVista('panel_estudiante')} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none ${vista === 'panel_estudiante' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'bg-transparent text-gray-600 hover:bg-gray-200'}`}>
              <span className="material-symbols-outlined">school</span> Mis Evaluaciones
            </button>
            <button onClick={() => setVista('mis_resultados')} className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all cursor-pointer border-none text-left outline-none ${vista === 'mis_resultados' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'bg-transparent text-gray-600 hover:bg-gray-200'}`}>
              <span className="material-symbols-outlined">grading</span> Mis Resultados
            </button>
          </>
        )}
      </div>

      {/* SECCIÓN INFERIOR: TARJETA DE CRÉDITOS (Solo Docentes) */}
      {rol === 'docente' && (
        <div className="mb-4 bg-blue-50 border border-blue-100 rounded-xl p-4 text-center shadow-sm">
          <span className="material-symbols-outlined text-blue-500 mb-1 text-3xl">generating_tokens</span>
          <p className="text-sm text-blue-800 font-bold uppercase tracking-wide">Créditos IA</p>
          <h3 className="text-3xl font-black text-blue-600 mt-1">{creditos}</h3>
        </div>
      )}
      
    </aside>
  );
}

export default Sidebar;