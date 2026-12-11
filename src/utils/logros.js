// 6.12 Textos de la racha y fechas de las insignias.

/** Lo que se dice de la racha: { titulo, detalle }. */
export function textoRacha({ actual, mejor, practico_hoy: practicoHoy }) {
  const dias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
  if (actual === 0) {
    return {
      titulo: 'Sin racha por ahora',
      detalle: mejor > 0
        ? `Tu mejor racha fue de ${dias(mejor)}. Repasa tus tarjetas o haz una práctica para empezar otra.`
        : 'Repasa tus tarjetas o haz una práctica para empezar una racha.',
    };
  }
  const titulo = `${dias(actual)} ${actual === 1 ? 'practicando' : 'seguidos practicando'}`;
  const hoy = practicoHoy ? 'Hoy ya practicaste.' : 'Practica hoy para no perderla.';
  const record = mejor > actual ? ` Tu mejor racha: ${dias(mejor)}.` : actual > 1 ? ' Es tu mejor racha.' : '';
  return { titulo, detalle: `${hoy}${record}` };
}

/** "12 de marzo de 2026" a partir de un día ("2026-03-12") o de una fecha UTC del backend. */
export function textoFechaLogro(fecha) {
  if (!fecha) return '';
  let d;
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    const [anio, mes, dia] = fecha.split('-').map(Number);
    d = new Date(anio, mes - 1, dia);
  } else {
    d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(fecha) ? fecha : `${fecha}Z`);
  }
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}
