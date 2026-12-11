// Configuración del examen (4.1): fecha límite, tiempo límite, intentos máximos y respuestas visibles.
import { minutosConExtra } from './ajustes';

export const MODOS_RESPUESTAS = [
  { valor: 'al_entregar', texto: 'Al entregar', detalle: 'El estudiante ve la clave, la retroalimentación y la cita al documento en cuanto entrega.' },
  { valor: 'despues_del_cierre', texto: 'Después de la fecha límite', detalle: 'Mientras el examen esté abierto solo ve su calificación; así las respuestas no circulan entre el grupo.' },
  { valor: 'nunca', texto: 'Nunca', detalle: 'Solo ve su calificación. Tampoco puede generar la práctica de lo que falló.' },
];

/** El backend guarda UTC sin zona: se agrega 'Z' para interpretarla bien. */
export const fechaUtc = (fecha) =>
  (fecha ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(fecha) ? fecha : `${fecha}Z`) : null);

/** Fecha del backend -> valor de <input type="datetime-local"> (hora local). */
export function aValorFechaLocal(fecha) {
  const d = fechaUtc(fecha);
  if (!d) return '';
  const dos = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/** Valor de <input type="datetime-local"> -> ISO con zona (el backend lo pasa a UTC). */
export const deValorFechaLocal = (valor) => (valor ? new Date(valor).toISOString() : null);

export const formatearFechaLimite = (fecha) =>
  fechaUtc(fecha)?.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) ?? '';

/** "12:05" o "1:02:05" para el reloj del examen. */
export function formatearReloj(totalSegundos) {
  const s = Math.max(0, Math.floor(totalSegundos));
  const horas = Math.floor(s / 3600);
  const minutos = Math.floor((s % 3600) / 60);
  const segundos = String(s % 60).padStart(2, '0');
  return horas > 0 ? `${horas}:${String(minutos).padStart(2, '0')}:${segundos}` : `${String(minutos).padStart(2, '0')}:${segundos}`;
}

/** ¿Tiene algún límite o cambia cuándo se ven las respuestas? */
export const tieneConfiguracion = (config) =>
  !!config && (config.fecha_limite || config.tiempo_limite || config.intentos_maximos
    || config.barajar_preguntas || config.barajar_opciones || config.guia_estudio || config.posicion_grupo
    || (config.mostrar_respuestas && config.mostrar_respuestas !== 'al_entregar'));

/**
 * Resumen en chips: [{ icono, texto }]. `estado` (opcional, del estudiante) agrega los intentos usados;
 * `ajustes` (6.10, del estudiante) suma su tiempo extra al tiempo para responder.
 */
export function resumenConfiguracion(config, estado = null, ajustes = null) {
  if (!config) return [];
  const chips = [];
  if (config.fecha_limite) {
    const cerrado = fechaUtc(config.fecha_limite) < new Date();
    chips.push({ icono: cerrado ? 'event_busy' : 'event', texto: `${cerrado ? 'Cerró' : 'Cierra'} el ${formatearFechaLimite(config.fecha_limite)}` });
  }
  if (config.tiempo_limite) {
    const extra = ajustes?.tiempo_extra > 0 ? ` (con tu +${ajustes.tiempo_extra} %)` : '';
    chips.push({ icono: 'timer', texto: `${minutosConExtra(config.tiempo_limite, ajustes)} min para responder${extra}` });
  }
  if (config.intentos_maximos) {
    chips.push({
      icono: 'replay',
      texto: estado
        ? `Intentos: ${Math.min(estado.intentos_usados, config.intentos_maximos)} de ${config.intentos_maximos}`
        : `${config.intentos_maximos} ${config.intentos_maximos === 1 ? 'intento' : 'intentos'}`,
    });
  }
  if (config.barajar_preguntas || config.barajar_opciones) {
    chips.push({ icono: 'shuffle', texto: config.barajar_preguntas && config.barajar_opciones ? 'Preguntas y opciones en otro orden' : config.barajar_preguntas ? 'Preguntas en otro orden' : 'Opciones en otro orden' });
  }
  if (config.mostrar_respuestas === 'despues_del_cierre') chips.push({ icono: 'visibility_lock', texto: 'Respuestas después del cierre' });
  if (config.mostrar_respuestas === 'nunca') chips.push({ icono: 'visibility_off', texto: 'Sin mostrar respuestas' });
  if (config.posicion_grupo) chips.push({ icono: 'groups', texto: 'Posición anónima en el grupo' }); // 6.13
  return chips;
}

/** Por qué el estudiante no puede iniciar (motivo del backend) en palabras. */
export const textoMotivo = (motivo) => ({
  cerrado: 'Esta evaluación ya cerró.',
  sin_intentos: 'Ya usaste todos tus intentos.',
}[motivo] ?? null);

/** Qué ve el estudiante cuando las respuestas no se muestran. */
export function textoRespuestasOcultas(config) {
  if (config?.mostrar_respuestas === 'despues_del_cierre' && config.fecha_limite) {
    return `Tu docente mostrará las respuestas correctas y la retroalimentación después del cierre (${formatearFechaLimite(config.fecha_limite)}).`;
  }
  return 'Tu docente decidió no mostrar las respuestas correctas de esta evaluación. Aquí ves solo tu calificación y lo que respondiste.';
}
