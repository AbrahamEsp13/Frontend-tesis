import React from 'react';
import Notificaciones from './Notificaciones';
import Logo from '../ui/Logo';
import Boton from '../ui/Boton';
const opcionMenu = 'w-full text-left px-5 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium cursor-pointer flex items-center gap-3 border-none bg-transparent outline-none focus-visible:bg-gray-100 dark:focus-visible:bg-gray-700';

function Navbar({
  rol,
  usuario,
  setVista,
  modoExamenActivo,
  intentarSalirExamen,
  menuUsuarioAbierto,
  setMenuUsuarioAbierto,
  cerrarSesion,
  abrirMenuMovil,
  notificaciones,
  notificacionesAbiertas,
  setNotificacionesAbiertas,
  abrirNotificacion,
}) {
  const irA = (vista) => {
    setVista(vista);
    setMenuUsuarioAbierto(false);
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 h-16 ${modoExamenActivo ? 'bg-white dark:bg-gray-900' : 'bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-800'} z-50 flex items-center justify-between px-4 md:px-8`}>
      <div className="flex items-center gap-2">
        {!modoExamenActivo && abrirMenuMovil && (
          <Boton variante="sutil" tamano="lg" icono="menu" onClick={abrirMenuMovil} aria-label="Abrir menú" className="md:hidden" />
        )}
        <button
          type="button"
          className={`flex cursor-pointer bg-transparent border-none outline-none p-0 rounded-lg focus-visible:ring-2 focus-visible:ring-marca-400 ${modoExamenActivo ? 'select-none' : ''}`}
          onClick={modoExamenActivo ? intentarSalirExamen : () => setVista(rol === 'docente' ? 'inicio' : 'panel_estudiante')}
          aria-label="QuizAI: ir al inicio"
        >
          <Logo />
        </button>
      </div>

      {!modoExamenActivo && (
        <div className="flex items-center gap-1 sm:gap-3">
          {notificaciones && (
            <Notificaciones
              notificaciones={notificaciones}
              abierto={notificacionesAbiertas}
              setAbierto={(abrir) => {
                setNotificacionesAbiertas(abrir);
                if (abrir) setMenuUsuarioAbierto(false);
              }}
              abrir={abrirNotificacion}
            />
          )}
          <Boton variante="sutil" tamano="lg" icono="help" aria-label="Ayuda" className="max-sm:hidden" />

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMenuUsuarioAbierto(!menuUsuarioAbierto);
                setNotificacionesAbiertas?.(false);
              }}
              aria-label="Menú de la cuenta"
              aria-expanded={menuUsuarioAbierto}
              className="rounded-full bg-transparent border-none p-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400"
            >
              <img
                src={usuario?.foto_perfil || `https://api.dicebear.com/7.x/avataaars/svg?seed=${usuario?.nombre || 'Felix'}`}
                alt=""
                className="w-9 h-9 rounded-full border-2 border-transparent hover:border-marca-500 transition-all object-cover bg-marca-100"
              />
            </button>

            {menuUsuarioAbierto && (
              <>
                {/* Clic fuera del menú: lo cierra */}
                <button type="button" aria-label="Cerrar menú de la cuenta" onClick={() => setMenuUsuarioAbierto(false)} className="fixed inset-0 w-full h-full bg-transparent border-none cursor-default z-40" />
                <div className="absolute right-0 mt-3 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 py-2 z-50 overflow-hidden">
                  <button onClick={() => irA('perfil')} className={opcionMenu}>
                    <span className="material-symbols-outlined text-lg">person</span> Ver perfil
                  </button>
                  <button onClick={() => irA('configuracion')} className={opcionMenu}>
                    <span className="material-symbols-outlined text-lg">settings</span> Configuración
                  </button>
                  <div className="border-t border-gray-100 dark:border-gray-700 my-1"></div>
                  <button onClick={cerrarSesion} className="w-full text-left px-5 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors font-bold cursor-pointer flex items-center gap-3 border-none bg-transparent outline-none">
                    <span className="material-symbols-outlined text-lg">logout</span> Cerrar Sesión
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
