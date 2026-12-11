// 6.6 Calendario de pendientes del estudiante: sus evaluaciones por fecha de cierre, en vista de semana.
// Usa lo que ya trae la lista de evaluaciones (configuración 4.1 y `mi_estado`) y sus intentos entregados.
import { fechaUtc } from './configuracion';
import { minutosConExtra } from './ajustes';

const DIA_MS = 24 * 60 * 60 * 1000;
export const URGENTE_HORAS = 24; // cierra en menos de un día

/** Lunes 00:00 (hora local) de la semana de `fecha`. */
export function inicioDeSemana(fecha) {
  const d = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** Los 7 días (00:00 local) de la semana que empieza en `lunes`. */
export const diasDeSemana = (lunes) =>
  Array.from({ length: 7 }, (_, i) => new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i));

export const mismoDia = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * Estado de cada evaluación para el calendario:
 * - 'en_curso': la empezó y no la ha entregado (puede retomarla).
 * - 'pendiente': puede presentarla y aún no la entrega.
 * - 'mejorable': ya la entregó y le quedan intentos.
 * - 'entregada': ya la entregó y no le quedan intentos (o ya cerró).
 * - 'perdida': cerró (o se quedó sin intentos) sin entregarla.
 */
export function estadoEvaluacion(registro, entregada) {
  const estado = registro.mi_estado || {};
  if (estado.en_curso) return 'en_curso';
  if (estado.puede_iniciar === false) return entregada ? 'entregada' : 'perdida';
  return entregada ? 'mejorable' : 'pendiente';
}

/** Por hacer: lo que todavía puede presentar sin haberlo entregado. */
export const POR_HACER = ['en_curso', 'pendiente'];

/**
 * lista = evaluaciones del estudiante (GET /api/cuestionarios); porExamen = agruparPorExamen(sus intentos).
 * Devuelve [{ id, nombre, materia, clases, cierre (Date | null), tiempoLimite, restantes, maximos,
 *   estado, mejor (calificación o null), registro }], ordenadas por cierre (las sin fecha al final).
 */
export function evaluacionesDelCalendario(lista, porExamen) {
  const resultados = new Map(porExamen.map((g) => [g.cuestionarioId, g]));
  return lista.map((registro) => {
    const grupo = resultados.get(registro.id);
    const config = registro.configuracion || {};
    return {
      id: registro.id,
      nombre: registro.nombre_examen || registro.nombre_documento,
      materia: registro.materia,
      clases: registro.clases || [],
      cierre: fechaUtc(config.fecha_limite),
      tiempoLimite: minutosConExtra(config.tiempo_limite, registro.mis_ajustes), // 6.10: con su tiempo extra
      restantes: registro.mi_estado?.intentos_restantes ?? null,
      maximos: config.intentos_maximos || null,
      estado: estadoEvaluacion(registro, !!grupo),
      mejor: grupo ? grupo.mejor.calificacion : null,
      registro,
    };
  }).sort((a, b) => (a.cierre === null) - (b.cierre === null) || (a.cierre ?? 0) - (b.cierre ?? 0));
}

/** "en 3 días", "en 5 h 20 min", "en 12 min", "cerró hace 2 días". */
export function textoRestante(cierre, ahora) {
  const diferencia = cierre - ahora;
  const absoluta = Math.abs(diferencia);
  const minutos = Math.floor(absoluta / 60000);
  const horas = Math.floor(minutos / 60);
  const dias = Math.floor(absoluta / DIA_MS);
  let texto;
  if (dias >= 2) texto = `${dias} días`;
  else if (horas >= 1) texto = `${horas} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`;
  else texto = `${Math.max(1, minutos)} min`;
  return diferencia >= 0 ? `en ${texto}` : `cerró hace ${texto}`;
}

export const esUrgente = (cierre, ahora) => cierre > ahora && cierre - ahora < URGENTE_HORAS * 60 * 60 * 1000;

/** "lun 7 dic" para el encabezado de cada día; "7 – 13 de diciembre de 2026" para la semana. */
export const formatearDiaCorto = (dia) => dia.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
export const formatearHora = (fecha) => fecha.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
export function formatearSemana(lunes) {
  const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6);
  const fin = domingo.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const inicio = lunes.toLocaleDateString(undefined, lunes.getMonth() === domingo.getMonth() ? { day: 'numeric' } : { day: 'numeric', month: 'long' });
  return `${inicio} – ${fin}`;
}
