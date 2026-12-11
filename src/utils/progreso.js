// 6.5 Panel de progreso del estudiante: sus calificaciones por materia, con promedio y tendencia.
// Se calcula con sus intentos ("Mis resultados"), sin pedir nada nuevo al backend.
import { APROBATORIA, agruparPorExamen } from './estadisticas';

export const SIN_MATERIA = 'Sin materia';
/** Cambio por evaluación (en puntos de 10) a partir del cual la tendencia sube o baja. */
export const UMBRAL_TENDENCIA = 0.2;

const fechaUTC = (fecha) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(fecha) ? fecha : `${fecha}Z`);
const promedio = (valores) => (valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null);

/**
 * Pendiente de la recta de mínimos cuadrados de los valores en orden (cambio por evaluación).
 * null con menos de 2 valores.
 */
export function pendiente(valores) {
  const n = valores.length;
  if (n < 2) return null;
  const mediaX = (n - 1) / 2;
  const mediaY = promedio(valores);
  let arriba = 0;
  let abajo = 0;
  valores.forEach((y, x) => {
    arriba += (x - mediaX) * (y - mediaY);
    abajo += (x - mediaX) ** 2;
  });
  return arriba / abajo;
}

/** { clave: 'subiendo' | 'bajando' | 'estable' | 'sin_datos', cambio } a partir de las calificaciones en orden. */
export function tendencia(valores) {
  const cambio = pendiente(valores);
  if (cambio === null) return { clave: 'sin_datos', cambio: null };
  if (cambio >= UMBRAL_TENDENCIA) return { clave: 'subiendo', cambio };
  if (cambio <= -UMBRAL_TENDENCIA) return { clave: 'bajando', cambio };
  return { clave: 'estable', cambio };
}

/**
 * Cada examen cuenta una vez, con su MEJOR calificación (como en Mis resultados), en la fecha en que lo
 * presentó por primera vez. Devuelve:
 * { materias: [{ materia, evaluaciones: [{ cuestionarioId, nombre, fecha, calificacion, intentos, mejorIntentoId }]
 *   (de la más antigua a la más reciente), promedio, aprobadas, tendencia }] (la más reciente primero),
 *   general: { evaluaciones, promedio, aprobadas, tendencia } }.
 */
export function progresoPorMateria(intentos) {
  const evaluaciones = agruparPorExamen(intentos).map((grupo) => ({
    cuestionarioId: grupo.cuestionarioId,
    nombre: grupo.nombre,
    materia: grupo.materia?.trim() || SIN_MATERIA,
    // agruparPorExamen deja los intentos del más reciente al más antiguo
    fecha: fechaUTC(grupo.intentos[grupo.intentos.length - 1].fecha),
    calificacion: grupo.mejor.calificacion,
    intentos: grupo.intentos.length,
    mejorIntentoId: grupo.mejor.id,
  })).sort((a, b) => a.fecha - b.fecha);

  const resumen = (lista) => {
    const notas = lista.map((e) => e.calificacion);
    return {
      promedio: promedio(notas),
      aprobadas: notas.filter((c) => c >= APROBATORIA).length,
      tendencia: tendencia(notas),
    };
  };

  const porMateria = new Map();
  for (const evaluacion of evaluaciones) {
    if (!porMateria.has(evaluacion.materia)) porMateria.set(evaluacion.materia, []);
    porMateria.get(evaluacion.materia).push(evaluacion);
  }
  const materias = [...porMateria.entries()]
    .map(([materia, lista]) => ({ materia, evaluaciones: lista, ...resumen(lista) }))
    .sort((a, b) => b.evaluaciones[b.evaluaciones.length - 1].fecha - a.evaluaciones[a.evaluaciones.length - 1].fecha);

  return { materias, general: { evaluaciones: evaluaciones.length, ...resumen(evaluaciones) } };
}

const conSigno = (valor) => `${valor > 0 ? '+' : valor < 0 ? '−' : ''}${Math.abs(valor).toFixed(1)}`;

/** Texto de la tendencia para la interfaz. */
export function textoTendencia({ clave, cambio }) {
  if (clave === 'sin_datos') return 'Necesitas 2 evaluaciones para ver tu tendencia';
  const porEvaluacion = `${conSigno(cambio)} por evaluación`;
  if (clave === 'subiendo') return `Subiendo (${porEvaluacion})`;
  if (clave === 'bajando') return `Bajando (${porEvaluacion})`;
  return 'Estable';
}

export const formatearDia = (fecha) => fecha.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
