import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { guardarPreferenciasNotificaciones } from '../../api/notificaciones';
import Dialogo from '../ui/Dialogo';
import * as apiUsuarios from '../../api/usuarios';
import { useSesion } from '../../context/sesion';
import { COMPLEJIDADES, COMPLEJIDAD_PREDETERMINADA } from '../../utils/complejidad';
import CalidadGenerador from './CalidadGenerador';
import { guardarTema } from '../../utils/tema';

function PreferenciasIA({ usuario, notificar }) {
  const { actualizarUsuario } = useSesion();
  const guardada = usuario?.complejidad_preferida ?? COMPLEJIDAD_PREDETERMINADA;
  const [elegida, setElegida] = useState(guardada);
  const [enviando, setEnviando] = useState(false);

  const guardar = async () => {
    setEnviando(true);
    try {
      const { complejidad_preferida } = await apiUsuarios.guardarPreferencias(usuario.id, { complejidadPreferida: elegida });
      actualizarUsuario({ complejidad_preferida });
      notificar('Preferencias guardadas', 'Se usarán como valor inicial la próxima vez que generes un examen.', 'exito');
    } catch (err) {
      notificar('No se pudieron guardar las preferencias', err.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Nivel de complejidad predeterminado</label>
        <div className="space-y-3" role="radiogroup" aria-label="Nivel de complejidad predeterminado">
          {COMPLEJIDADES.map((nivel) => {
            const activo = elegida === nivel.valor;
            return (
              <button
                key={nivel.valor}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => setElegida(nivel.valor)}
                className={`w-full flex items-start gap-4 text-left p-4 rounded-2xl border-2 cursor-pointer outline-none transition-colors ${activo ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 hover:border-gray-300'}`}
              >
                <span className={`material-symbols-outlined mt-0.5 ${activo ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>{nivel.icono}</span>
                <span className="flex-1">
                  <span className="block font-bold text-gray-900 dark:text-white">
                    {nivel.nombre} {nivel.valor === COMPLEJIDAD_PREDETERMINADA && <span className="text-xs font-medium text-gray-400">(recomendado)</span>}
                  </span>
                  <span className="block text-sm text-gray-500 dark:text-gray-400">{nivel.descripcion}</span>
                </span>
                {activo && <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">check_circle</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800 flex items-start gap-3">
        <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 mt-0.5">info</span>
        <p className="text-sm text-blue-800 dark:text-blue-300">
          Este nivel aparecerá seleccionado al crear un examen. Puedes cambiarlo para un examen en particular sin modificar tu preferencia.
        </p>
      </div>

      <button onClick={guardar} disabled={enviando || elegida === guardada} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors cursor-pointer outline-none border-none disabled:opacity-50 disabled:cursor-not-allowed">
        {enviando ? 'Guardando...' : elegida === guardada ? 'Guardado' : 'Guardar preferencias'}
      </button>

      <CalidadGenerador />
    </div>
  );
}

const MIN_PASSWORD = 8;
const campoPassword = 'w-full p-3.5 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 dark:text-white';

function CambiarPassword({ usuario, notificar }) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [enviando, setEnviando] = useState(false);

  const error =
    nueva && nueva.length < MIN_PASSWORD ? `La nueva contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
    : confirmacion && nueva !== confirmacion ? 'Las contraseñas no coinciden.'
    : null;
  const listo = actual && nueva && confirmacion && !error;

  const enviar = async (e) => {
    e.preventDefault();
    if (!listo) return;
    setEnviando(true);
    try {
      await apiUsuarios.cambiarPassword(usuario.id, { actual, nueva });
      setActual(''); setNueva(''); setConfirmacion('');
      notificar('Contraseña actualizada', 'Usa tu nueva contraseña la próxima vez que inicies sesión.', 'exito');
    } catch (err) {
      notificar('No se pudo cambiar la contraseña', err.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="space-y-5 max-w-md">
      <div>
        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Contraseña actual</label>
        <input type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} className={campoPassword} />
      </div>
      <div>
        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Nueva contraseña</label>
        <input type="password" autoComplete="new-password" placeholder={`Mínimo ${MIN_PASSWORD} caracteres`} value={nueva} onChange={(e) => setNueva(e.target.value)} className={campoPassword} />
      </div>
      <div>
        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Confirmar nueva contraseña</label>
        <input type="password" autoComplete="new-password" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} className={campoPassword} />
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400 font-medium">{error}</p>}
      <button type="submit" disabled={!listo || enviando} className="px-6 py-3 bg-gray-800 hover:bg-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 text-white font-bold rounded-xl transition-colors cursor-pointer outline-none border-none disabled:opacity-50 disabled:cursor-not-allowed">
        {enviando ? 'Actualizando...' : 'Actualizar Contraseña'}
      </button>
    </form>
  );
}

function EliminarCuenta({ usuario, notificar, alEliminar }) {
  const [abierto, setAbierto] = useState(false);
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cerrar = () => { setAbierto(false); setPassword(''); };

  const eliminar = async () => {
    if (!password || enviando) return;
    setEnviando(true);
    try {
      await apiUsuarios.eliminarCuenta(usuario.id, password);
      cerrar();
      alEliminar();
    } catch (err) {
      notificar('No se pudo eliminar la cuenta', err.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  const queSeBorra = usuario?.rol === 'docente'
    ? 'tus exámenes, las calificaciones de tus estudiantes en ellos y tus clases'
    : 'tus calificaciones y tu inscripción en clases';

  return (
    <div className="mt-12 pt-8 border-t border-red-100 dark:border-red-900/30">
      <h4 className="font-bold text-red-600 dark:text-red-400 mb-2">Zona de Peligro</h4>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Se borrarán tu cuenta y {queSeBorra}. No hay vuelta atrás.</p>
      <button onClick={() => setAbierto(true)} className="px-6 py-3 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 font-bold rounded-xl transition-colors cursor-pointer border border-red-200 dark:border-red-800/50 outline-none">
        Eliminar cuenta permanentemente
      </button>

      <Dialogo
        abierto={abierto}
        icono="delete_forever"
        color="red"
        ancho="md"
        titulo="¿Eliminar tu cuenta?"
        textoConfirmar={enviando ? 'Eliminando...' : 'Sí, eliminar mi cuenta'}
        onConfirmar={eliminar}
        onCancelar={cerrar}
      >
        <span className="block mb-4">Se borrarán tu cuenta y {queSeBorra}. <strong className="text-gray-700 dark:text-gray-200">No se puede deshacer.</strong></span>
        <input
          type="password"
          autoComplete="current-password"
          placeholder="Escribe tu contraseña para confirmar"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') eliminar(); }}
          className="w-full p-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-red-500 text-gray-900 dark:text-white"
        />
      </Dialogo>
    </div>
  );
}

/** 4.8: avisos por correo (en la app siempre llegan). Se guarda al cambiar el interruptor. */
function PreferenciasNotificaciones({ usuario, notificar }) {
  const { actualizarUsuario } = useSesion();
  const activo = usuario?.correo_notificaciones !== false; // sin dato = activado
  const [guardando, setGuardando] = useState(false);
  const docente = usuario?.rol === 'docente';

  const alternar = async () => {
    setGuardando(true);
    try {
      const { correo } = await guardarPreferenciasNotificaciones({ correo: !activo });
      actualizarUsuario({ correo_notificaciones: correo });
    } catch (err) {
      notificar('No se pudo guardar', err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 p-6 border border-gray-200 dark:border-gray-700 rounded-2xl bg-gray-50 dark:bg-gray-900/50">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full flex items-center justify-center bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300 shrink-0">
            <span className="material-symbols-outlined text-2xl" aria-hidden="true">mail</span>
          </div>
          <div>
            <h4 id="titulo-avisos-correo" className="font-bold text-gray-900 dark:text-white text-lg m-0">Avisos por correo</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 m-0">
              {docente
                ? 'Te escribimos cuando tus estudiantes entregan una evaluación.'
                : 'Te escribimos cuando hay una evaluación nueva en tus clases o cuando una está por cerrar y no la has entregado.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          aria-labelledby="titulo-avisos-correo"
          disabled={guardando}
          onClick={alternar}
          className={`w-16 h-8 rounded-full transition-colors relative cursor-pointer outline-none border-none shrink-0 focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60 ${activo ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
        >
          <div className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform shadow-md ${activo ? 'translate-x-9' : 'translate-x-1'}`}></div>
        </button>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 m-0 flex items-start gap-2">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">info</span>
        Solo te escribimos si no viste el aviso en la campana de QuizAI unos minutos después, y juntamos varios avisos en un mismo correo.
      </p>
    </div>
  );
}

const PESTANAS = ['apariencia', 'notificaciones', 'ia', 'seguridad'];

function VistaConfiguracion({ usuario, notificar, alEliminarCuenta }) {
  // ?seccion=notificaciones abre esa pestaña (el enlace de los correos de avisos)
  const [parametros] = useSearchParams();
  const [pestanaActiva, setPestanaActiva] = useState(() => {
    const pedida = parametros.get('seccion');
    return PESTANAS.includes(pedida) && (pedida !== 'ia' || usuario?.rol === 'docente') ? pedida : 'apariencia';
  });
  // El tema se aplica al arrancar la app (main.jsx); aquí solo se cambia
  const [modoOscuro, setModoOscuro] = useState(() => document.documentElement.classList.contains('dark'));

  const alternarTema = () => {
    const nuevoModo = !modoOscuro;
    guardarTema(nuevoModo);
    setModoOscuro(nuevoModo);
  };

  return (
    <div className="max-w-6xl mx-auto mt-8 flex flex-col md:flex-row gap-8">
      
      {/* MENÚ LATERAL DE CONFIGURACIÓN */}
      <div className="w-full md:w-1/4">
        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-6">Configuración</h2>
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col">
          
          <button 
            onClick={() => setPestanaActiva('apariencia')}
            className={`flex items-center gap-3 px-6 py-4 text-left font-bold transition-colors cursor-pointer outline-none border-none ${pestanaActiva === 'apariencia' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-l-4 border-blue-600' : 'bg-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
          >
            <span className="material-symbols-outlined">palette</span> Apariencia
          </button>
          
          <button 
            onClick={() => setPestanaActiva('notificaciones')}
            className={`flex items-center gap-3 px-6 py-4 text-left font-bold transition-colors cursor-pointer outline-none border-none ${pestanaActiva === 'notificaciones' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-l-4 border-blue-600' : 'bg-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
          >
            <span className="material-symbols-outlined">notifications</span> Notificaciones
          </button>

          {usuario?.rol === 'docente' && (
            <button 
              onClick={() => setPestanaActiva('ia')}
              className={`flex items-center gap-3 px-6 py-4 text-left font-bold transition-colors cursor-pointer outline-none border-none ${pestanaActiva === 'ia' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-l-4 border-blue-600' : 'bg-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
            >
              <span className="material-symbols-outlined">psychology</span> Preferencias IA
            </button>
          )}
          
          <button 
            onClick={() => setPestanaActiva('seguridad')}
            className={`flex items-center gap-3 px-6 py-4 text-left font-bold transition-colors cursor-pointer outline-none border-none ${pestanaActiva === 'seguridad' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-l-4 border-blue-600' : 'bg-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
          >
            <span className="material-symbols-outlined">lock</span> Seguridad
          </button>
          
        </div>
      </div>

      {/* ÁREA DE CONTENIDO */}
      <div className="w-full md:w-3/4">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 min-h-[400px]">
          
          {/* --- PESTAÑA: APARIENCIA --- */}
          {pestanaActiva === 'apariencia' && (
            <div className="animate-fade-in">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Tema de la Interfaz</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-8">Personaliza cómo se ve QuizAI en este dispositivo.</p>
              
              <div className="flex items-center justify-between p-6 border border-gray-200 dark:border-gray-700 rounded-2xl bg-gray-50 dark:bg-gray-900/50">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${modoOscuro ? 'bg-indigo-900 text-indigo-300' : 'bg-yellow-100 text-yellow-600'}`}>
                    <span className="material-symbols-outlined text-2xl">
                      {modoOscuro ? 'dark_mode' : 'light_mode'}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white text-lg">Modo Oscuro</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Reduce el cansancio visual en entornos sin luz.</p>
                  </div>
                </div>
                
                {/* INTERRUPTOR (TOGGLE) */}
                <button 
                  onClick={alternarTema}
                  className={`w-16 h-8 rounded-full transition-colors relative cursor-pointer outline-none border-none ${modoOscuro ? 'bg-blue-600' : 'bg-gray-300'}`}
                >
                  <div className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform shadow-md ${modoOscuro ? 'translate-x-9' : 'translate-x-1'}`}></div>
                </button>
              </div>
            </div>
          )}

          {/* --- PESTAÑA: NOTIFICACIONES --- */}
          {pestanaActiva === 'notificaciones' && (
            <div className="animate-fade-in">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Notificaciones</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-8">Los avisos siempre aparecen en la campana de la barra superior. Aquí eliges si también te llegan por correo a {usuario?.correo}.</p>

              <PreferenciasNotificaciones usuario={usuario} notificar={notificar} />
            </div>
          )}

          {/* --- PESTAÑA: PREFERENCIAS IA --- */}
          {pestanaActiva === 'ia' && (
            <div className="animate-fade-in">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Ajustes del Generador IA</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-8">Configura los parámetros predeterminados para tus cuestionarios.</p>
              
              <PreferenciasIA usuario={usuario} notificar={notificar} />
            </div>
          )}

          {/* --- PESTAÑA: SEGURIDAD --- */}
          {pestanaActiva === 'seguridad' && (
            <div className="animate-fade-in">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Seguridad de la Cuenta</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-8">Administra tus credenciales y datos personales.</p>
              
              <CambiarPassword usuario={usuario} notificar={notificar} />
              <EliminarCuenta usuario={usuario} notificar={notificar} alEliminar={alEliminarCuenta} />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default VistaConfiguracion;