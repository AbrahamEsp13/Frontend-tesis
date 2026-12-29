import React from 'react';
import Boton from '../ui/Boton';
import { useAvisosDispositivo } from '../../hooks/useAvisosDispositivo';
import { useInstalarApp } from '../../hooks/useInstalarApp';

function Fila({ icono, titulo, idTitulo, children, accion }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-6 border border-gray-200 dark:border-gray-700 rounded-2xl bg-gray-50 dark:bg-gray-900/50">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className="w-12 h-12 rounded-full flex items-center justify-center bg-marca-100 text-marca-600 dark:bg-marca-900/40 dark:text-marca-300 shrink-0">
          <span className="material-symbols-outlined text-2xl" aria-hidden="true">{icono}</span>
        </div>
        <div className="min-w-0">
          <h4 id={idTitulo} className="font-bold text-gray-900 dark:text-white text-lg m-0">{titulo}</h4>
          <div className="text-sm text-gray-500 dark:text-gray-400">{children}</div>
        </div>
      </div>
      {accion}
    </div>
  );
}

function Interruptor({ activo, deshabilitado, onClick, idTitulo }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-labelledby={idTitulo}
      disabled={deshabilitado}
      onClick={onClick}
      className={`w-16 h-8 rounded-full transition-colors relative cursor-pointer outline-none border-none shrink-0 focus-visible:ring-2 focus-visible:ring-marca-400 disabled:opacity-60 ${activo ? 'bg-marca-600' : 'bg-gray-300 dark:bg-gray-600'}`}
    >
      <div className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform shadow-md ${activo ? 'translate-x-9' : 'translate-x-1'}`}></div>
    </button>
  );
}

const PASOS_IOS = 'En Safari toca Compartir (el cuadro con la flecha) y luego "Agregar a pantalla de inicio".';

/** 6.11 Avisos aunque QuizAI no esté abierto (Web Push) en este dispositivo. */
function AvisosEnDispositivo({ notificar, docente, ios, instalada }) {
  const { estado, ocupado, activar, desactivar, probar } = useAvisosDispositivo({ notificar });
  const activo = estado === 'activo';
  const motivos = docente ? 'cuando tus estudiantes entregan o piden revisar una calificación' : 'cuando hay una evaluación nueva, una está por cerrar o tu docente responde tu solicitud';

  let detalle;
  if (estado === 'no_soportado') {
    detalle = ios && !instalada
      ? `En iPhone y iPad los avisos funcionan con la app instalada. ${PASOS_IOS} Después abre QuizAI desde ese ícono y actívalos aquí.`
      : 'Este navegador no permite avisos. Prueba con Chrome, Edge, Firefox o Safari actualizados.';
  } else if (estado === 'sin_servidor') {
    detalle = 'Los avisos en el dispositivo todavía no están disponibles en este servidor.';
  } else if (estado === 'bloqueado') {
    detalle = 'Bloqueaste las notificaciones de QuizAI en este navegador. Para activarlas, permítelas en los permisos del sitio (el candado junto a la dirección) y vuelve a esta página.';
  } else {
    detalle = `Te avisamos en este ${ios ? 'dispositivo' : 'celular o computadora'} ${motivos}, aunque no tengas QuizAI abierto.`;
  }

  const disponible = estado === 'activo' || estado === 'inactivo';
  return (
    <Fila
      icono="notifications_active"
      titulo="Avisos en este dispositivo"
      idTitulo="titulo-avisos-dispositivo"
      accion={disponible && (
        <Interruptor
          activo={activo}
          deshabilitado={ocupado}
          onClick={activo ? desactivar : activar}
          idTitulo="titulo-avisos-dispositivo"
        />
      )}
    >
      <p className="m-0">{estado === 'cargando' ? 'Revisando si este dispositivo puede recibir avisos...' : detalle}</p>
      {activo && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Boton variante="texto" tamano="sm" icono="send" onClick={probar} disabled={ocupado} className="-ml-2">
            Enviar un aviso de prueba
          </Boton>
          <span className="text-xs">Se desactivan al cerrar sesión en este dispositivo.</span>
        </div>
      )}
    </Fila>
  );
}

/** 6.11 Instalar QuizAI como app (ícono en la pantalla de inicio, ventana propia). */
function InstalarApp({ notificar, ios, instalada, disponible, instalar }) {
  const alInstalar = async () => {
    if (await instalar()) notificar('QuizAI instalada', 'Ábrela desde su ícono en tu pantalla de inicio o en tus aplicaciones.');
  };

  let detalle;
  if (instalada) detalle = 'Ya estás usando QuizAI como app instalada.';
  else if (disponible) detalle = 'Agrega QuizAI a tu pantalla de inicio o a tus aplicaciones para abrirla como una app, en su propia ventana.';
  else if (ios) detalle = `Agrégala a tu pantalla de inicio: ${PASOS_IOS}`;
  else detalle = 'Si tu navegador lo permite, búscalo en su menú como "Instalar app" o "Agregar a la pantalla de inicio". En Chrome y Edge aparece también un ícono de instalar en la barra de direcciones.';

  return (
    <Fila
      icono="install_mobile"
      titulo="Instalar la app"
      idTitulo="titulo-instalar-app"
      accion={!instalada && disponible && <Boton icono="download" onClick={alInstalar}>Instalar QuizAI</Boton>}
    >
      <p className="m-0">{detalle}</p>
    </Fila>
  );
}

function AvisosDispositivo({ notificar, docente }) {
  const instalacion = useInstalarApp();
  return (
    <div className="space-y-4">
      <AvisosEnDispositivo notificar={notificar} docente={docente} ios={instalacion.ios} instalada={instalacion.instalada} />
      <InstalarApp notificar={notificar} {...instalacion} />
    </div>
  );
}

export default AvisosDispositivo;
