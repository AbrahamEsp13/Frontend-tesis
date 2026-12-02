// Textos de las notificaciones (4.8).
import { fechaUtc, formatearFechaLimite } from './configuracion';

/** Título y detalle de una notificación (el backend solo manda los datos). */
export function textoNotificacion(n) {
  const examen = `«${n.nombre_examen}»`;
  if (n.tipo === 'nuevo_examen') {
    return { titulo: `Nueva evaluación: ${examen}`, detalle: 'Ya puedes presentarla.' };
  }
  if (n.tipo === 'por_vencer') {
    return { titulo: `${examen} cierra pronto`, detalle: `Cierra el ${formatearFechaLimite(n.fecha_limite)} y aún no la entregas.` };
  }
  const cantidad = n.cantidad || 1;
  let titulo;
  if (!n.estudiante) titulo = cantidad === 1 ? `Entrega nueva en ${examen}` : `${cantidad} entregas nuevas en ${examen}`;
  else if (cantidad === 1) titulo = `${n.estudiante} entregó ${examen}`;
  else titulo = `${n.estudiante} y ${cantidad - 1} ${cantidad === 2 ? 'entrega más' : 'entregas más'} en ${examen}`;
  return { titulo, detalle: 'Ver resultados' };
}

/** "hace 5 min", "hace 3 h", "hace 2 días" o la fecha. */
export function haceCuanto(fecha, ahora = new Date()) {
  const d = fechaUtc(fecha);
  if (!d) return '';
  const minutos = Math.floor((ahora - d) / 60000);
  if (minutos < 1) return 'ahora';
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
  return d.toLocaleDateString(undefined, { dateStyle: 'medium' });
}
