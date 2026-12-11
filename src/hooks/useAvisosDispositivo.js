import { useCallback, useEffect, useState } from 'react';
import { avisoDePrueba, borrarSuscripcion, guardarSuscripcion, obtenerClavePush } from '../api/push';
import { soportaPush, suscribirNavegador, suscripcionActual } from '../utils/dispositivo';

/**
 * 6.11 Avisos en este dispositivo (Web Push).
 * estado: 'cargando' | 'no_soportado' | 'sin_servidor' | 'bloqueado' | 'inactivo' | 'activo'.
 */
export function useAvisosDispositivo({ notificar }) {
  const [estado, setEstado] = useState('cargando');
  const [clave, setClave] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    (async () => {
      if (!soportaPush()) { setEstado('no_soportado'); return; }
      let datos;
      try {
        datos = await obtenerClavePush();
      } catch {
        if (vigente) setEstado('sin_servidor');
        return;
      }
      if (!vigente) return;
      if (!datos?.disponible) { setEstado('sin_servidor'); return; }
      setClave(datos.clave_publica);
      if (Notification.permission === 'denied') { setEstado('bloqueado'); return; }
      const suscripcion = await suscripcionActual().catch(() => null);
      if (!vigente) return;
      if (suscripcion && Notification.permission === 'granted') {
        // Se confirma en el servidor que este dispositivo es de la cuenta actual
        guardarSuscripcion(suscripcion.toJSON()).catch(() => {});
        setEstado('activo');
      } else {
        setEstado('inactivo');
      }
    })();
    return () => { vigente = false; };
  }, []);

  const activar = useCallback(async () => {
    setOcupado(true);
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== 'granted') {
        setEstado(permiso === 'denied' ? 'bloqueado' : 'inactivo');
        return;
      }
      const suscripcion = await suscribirNavegador(clave);
      await guardarSuscripcion(suscripcion.toJSON());
      setEstado('activo');
      notificar('Avisos activados', 'Te avisaremos en este dispositivo aunque no tengas QuizAI abierto.');
    } catch (err) {
      notificar('No se pudieron activar los avisos', err.message || 'Inténtalo de nuevo.', 'error');
    } finally {
      setOcupado(false);
    }
  }, [clave, notificar]);

  const desactivar = useCallback(async () => {
    setOcupado(true);
    try {
      const suscripcion = await suscripcionActual();
      if (suscripcion) {
        await borrarSuscripcion(suscripcion.endpoint).catch(() => {});
        await suscripcion.unsubscribe();
      }
      setEstado('inactivo');
    } catch (err) {
      notificar('No se pudieron desactivar los avisos', err.message, 'error');
    } finally {
      setOcupado(false);
    }
  }, [notificar]);

  const probar = useCallback(async () => {
    setOcupado(true);
    try {
      await avisoDePrueba();
      notificar('Aviso enviado', 'Debería aparecer en unos segundos.');
    } catch (err) {
      notificar('No llegó el aviso de prueba', err.message, 'error');
    } finally {
      setOcupado(false);
    }
  }, [notificar]);

  return { estado, ocupado, activar, desactivar, probar };
}

export default useAvisosDispositivo;
