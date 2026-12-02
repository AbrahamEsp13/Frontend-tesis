import { useCallback, useEffect, useRef, useState } from 'react';
import { listarNotificaciones, marcarNotificacionLeida, marcarTodasLeidas } from '../api/notificaciones';

const INTERVALO_MS = 60_000;

/**
 * Notificaciones del usuario (4.8). Se consultan al entrar, cada minuto mientras la pestaña está
 * visible y al volver a ella. `activo` = false (p. ej. durante un examen) detiene las consultas.
 * `alLlegarNuevas(lista)` se llama cuando aparecen notificaciones sin leer que no había antes.
 */
export function useNotificaciones({ activo = true, alLlegarNuevas } = {}) {
  const [estado, setEstado] = useState({ lista: [], noLeidas: 0, cargando: true, error: null });
  const conocidas = useRef(null); // ids sin leer ya vistos (null = primera carga)
  const alLlegar = useRef(alLlegarNuevas);
  alLlegar.current = alLlegarNuevas;

  const cargar = useCallback(async () => {
    try {
      const { data, no_leidas: noLeidas } = await listarNotificaciones();
      const sinLeer = data.filter((n) => !n.leida);
      if (conocidas.current) {
        const nuevas = sinLeer.filter((n) => !conocidas.current.has(`${n.id}:${n.cantidad}`));
        if (nuevas.length) alLlegar.current?.(nuevas);
      }
      conocidas.current = new Set(sinLeer.map((n) => `${n.id}:${n.cantidad}`));
      setEstado({ lista: data, noLeidas, cargando: false, error: null });
    } catch (err) {
      setEstado((previo) => ({ ...previo, cargando: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    if (!activo) return undefined;
    cargar();
    const intervalo = setInterval(() => {
      if (document.visibilityState === 'visible') cargar();
    }, INTERVALO_MS);
    const alVolver = () => { if (document.visibilityState === 'visible') cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [activo, cargar]);

  const marcarLeida = useCallback(async (id) => {
    setEstado((previo) => {
      const antes = previo.lista.find((n) => n.id === id);
      if (!antes || antes.leida) return previo;
      return {
        ...previo,
        lista: previo.lista.map((n) => (n.id === id ? { ...n, leida: true } : n)),
        noLeidas: Math.max(0, previo.noLeidas - 1),
      };
    });
    try { await marcarNotificacionLeida(id); } catch { /* se corrige en la siguiente consulta */ }
  }, []);

  const marcarTodas = useCallback(async () => {
    setEstado((previo) => ({ ...previo, lista: previo.lista.map((n) => ({ ...n, leida: true })), noLeidas: 0 }));
    try { await marcarTodasLeidas(); } catch { cargar(); }
  }, [cargar]);

  return { ...estado, cargar, marcarLeida, marcarTodas };
}

export default useNotificaciones;
