import { request } from './cliente';

// 6.2 Repaso espaciado: las preguntas que el estudiante falló vuelven a los 1, 3 y 7 días.

/** { pendientes, proximas, dominadas, siguiente, siguiente_dia } (siguiente_dia: "2026-12-07" o null). */
export const resumenRepaso = () => request('/api/repaso/resumen');

/** Las tarjetas de hoy: { tarjetas: [{ id, etapa, examen, materia, pregunta }], intervalos, ...resumen }. */
export const tarjetasRepaso = () => request('/api/repaso');

/** resultado: 'bien' | 'mal'. Devuelve { tarjeta: { id, etapa, dominada, proxima, dias }, racha (6.12) }. */
export const repasarTarjeta = (tarjetaId, resultado) =>
  request(`/api/repaso/${tarjetaId}`, { method: 'POST', body: { resultado } });
