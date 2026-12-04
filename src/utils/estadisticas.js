// Cálculos para la vista de resultados del docente (a partir de los intentos del backend).
import { esCorta, fraccionEnIntento } from './tipos';
import { fuePresentada } from './orden';

export const APROBATORIA = 6; // misma frontera que el color verde/rojo del examen

/** Valores especiales del filtro de clase en la vista de resultados. */
export const TODAS_LAS_CLASES = 'todas';
export const SIN_CLASE = 'sin_clase';

/**
 * Filtra los intentos por clase (según la inscripción ACTUAL del estudiante).
 * SIN_CLASE: estudiantes que ya no están en ninguna de las clases asignadas.
 */
export function filtrarPorClase(intentos, filtro) {
  if (filtro === TODAS_LAS_CLASES) return intentos;
  if (filtro === SIN_CLASE) return intentos.filter((i) => !i.clase_ids?.length);
  return intentos.filter((i) => i.clase_ids?.includes(Number(filtro)));
}

const promedio = (valores) => (valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null);

/**
 * Agrupa los intentos por estudiante.
 * Cada fila: { estudianteId, nombre, correo, intentos (más reciente primero), mejor, ultimo }.
 */
export function resumenPorEstudiante(intentos) {
  const porEstudiante = new Map();
  for (const intento of intentos) {
    if (!porEstudiante.has(intento.estudiante_id)) {
      porEstudiante.set(intento.estudiante_id, {
        estudianteId: intento.estudiante_id,
        nombre: intento.nombre_estudiante,
        correo: intento.correo_estudiante,
        intentos: [],
      });
    }
    porEstudiante.get(intento.estudiante_id).intentos.push(intento);
  }
  return [...porEstudiante.values()]
    .map((fila) => {
      const ordenados = [...fila.intentos].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
      return {
        ...fila,
        intentos: ordenados,
        ultimo: ordenados[0],
        mejor: ordenados.reduce((m, i) => (i.calificacion > m.calificacion ? i : m)),
      };
    })
    .sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
}

/**
 * Intentos de UN estudiante agrupados por examen ("Mis resultados").
 * Llegan del más reciente al más antiguo; los grupos siguen el orden del último intento.
 * Cada grupo: { cuestionarioId, nombre, materia, intentos, ultimo, mejor }.
 */
export function agruparPorExamen(intentos) {
  const grupos = new Map();
  for (const intento of intentos) {
    if (!grupos.has(intento.cuestionario_id)) {
      grupos.set(intento.cuestionario_id, {
        cuestionarioId: intento.cuestionario_id,
        nombre: intento.nombre_examen,
        materia: intento.materia,
        intentos: [],
      });
    }
    grupos.get(intento.cuestionario_id).intentos.push(intento);
  }
  return [...grupos.values()].map((grupo) => ({
    ...grupo,
    ultimo: grupo.intentos[0],
    mejor: grupo.intentos.reduce((m, i) => (i.calificacion > m.calificacion ? i : m)),
  }));
}

/** Indicadores generales. Promedio y aprobados usan el MEJOR intento de cada estudiante. */
export function resumenGeneral(intentos, estudiantes) {
  const mejores = estudiantes.map((e) => e.mejor.calificacion);
  const tiempos = intentos.map((i) => i.tiempo_segundos).filter((t) => t != null);
  return {
    totalIntentos: intentos.length,
    totalEstudiantes: estudiantes.length,
    promedio: promedio(mejores),
    aprobados: mejores.filter((c) => c >= APROBATORIA).length,
    tiempoPromedio: promedio(tiempos),
  };
}

/**
 * Por cada pregunta, sobre TODOS los intentos:
 * { respondidas, aciertos, porcentaje, distractor: { opcion, veces } | null,
 *   erroresSeguros, erroresAdivinando, conSeguridad }.
 * - erroresSeguros: respuestas incorrectas marcadas como "seguro" (concepto mal aprendido).
 * - erroresAdivinando: respuestas incorrectas marcadas como "adivinando" (falta de estudio).
 * - conSeguridad: respuestas en las que el estudiante indicó su seguridad (es opcional).
 */
export function estadisticasPorPregunta(preguntas, intentos) {
  return preguntas.map((pregunta, indice) => {
    const clave = String(indice);
    const conteo = {};
    let respondidas = 0;
    let aciertos = 0;
    let erroresSeguros = 0;
    let erroresAdivinando = 0;
    let conSeguridad = 0;
    for (const intento of intentos) {
      const elegida = intento.respuestas?.[clave];
      if (elegida === undefined) continue;
      respondidas += 1;
      const seguro = intento.seguridad?.[clave];
      if (seguro !== undefined) conSeguridad += 1;
      const fraccion = fraccionEnIntento(pregunta, intento, indice);
      aciertos += fraccion; // en las cortas cuenta el puntaje (½ = medio acierto)
      if (fraccion < 1) {
        if (!esCorta(pregunta)) conteo[elegida] = (conteo[elegida] || 0) + 1;
        if (seguro === true) erroresSeguros += 1;
        if (seguro === false) erroresAdivinando += 1;
      }
    }
    const [opcion, veces] = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0] || [];
    return {
      respondidas,
      aciertos: Math.round(aciertos * 10) / 10,
      porcentaje: respondidas ? Math.round((aciertos / respondidas) * 100) : null,
      distractor: opcion ? { opcion, veces } : null,
      erroresSeguros,
      erroresAdivinando,
      conSeguridad,
    };
  });
}

/**
 * ¿El grupo cree dominar esta pregunta y no la domina?
 * Al menos 2 errores con seguridad y que sean 30% o más de las respuestas.
 */
export const hayFalsaSeguridad = (est) =>
  est.erroresSeguros >= 2 && est.erroresSeguros / est.respondidas >= 0.3;

/** Mínimo de estudiantes para calcular la discriminación (dos grupos de al menos 2). */
export const MIN_ESTUDIANTES_DISCRIMINACION = 6;
/** Mínimo de respuestas para considerar "muerta" una opción que nadie eligió. */
export const MIN_RESPUESTAS_DISTRACTOR = 5;

/**
 * Análisis de calidad de cada pregunta, con el MEJOR intento de cada estudiante:
 * - discriminacion: % de acierto del tercio con mejores calificaciones menos el del tercio
 *   con peores (de -1 a 1). Negativo = los mejores la fallan más que los demás: suele indicar
 *   una pregunta ambigua o con la clave equivocada. null si hay pocos estudiantes.
 * - pocoDiscriminante: discriminacion < 0.
 * - distractoresMuertos: opciones incorrectas que nadie eligió (con suficientes respuestas).
 */
export function analisisDePreguntas(preguntas, estudiantes) {
  const mejores = estudiantes.map((e) => e.mejor).sort((a, b) => b.calificacion - a.calificacion);
  const tercio = Math.floor(mejores.length / 3);
  const calcular = mejores.length >= MIN_ESTUDIANTES_DISCRIMINACION && tercio >= 2;
  const superior = mejores.slice(0, tercio);
  const inferior = mejores.slice(mejores.length - tercio);

  return preguntas.map((pregunta, indice) => {
    const clave = String(indice);
    // Solo los intentos en que se presentó (5.7: un examen impreso puede llevar solo algunas preguntas)
    const tasa = (grupo) => {
      const con = grupo.filter((i) => fuePresentada(i, indice));
      return con.length ? con.reduce((suma, i) => suma + fraccionEnIntento(pregunta, i, indice), 0) / con.length : null;
    };
    const [arriba, abajo] = calcular ? [tasa(superior), tasa(inferior)] : [null, null];
    const discriminacion = arriba !== null && abajo !== null ? arriba - abajo : null;

    const elegidas = mejores.map((i) => i.respuestas?.[clave]).filter((r) => r !== undefined);
    const distractoresMuertos = !esCorta(pregunta) && elegidas.length >= MIN_RESPUESTAS_DISTRACTOR
      ? pregunta.opciones.filter((op) => op !== pregunta.respuesta_correcta && !elegidas.includes(op))
      : [];

    return {
      discriminacion,
      pocoDiscriminante: discriminacion !== null && discriminacion < 0,
      distractoresMuertos,
    };
  });
}

/** Errores marcados como "seguro" en un intento (en las cortas, las que no valieron completo). */
export const erroresConSeguridad = (preguntas, intento) =>
  preguntas.filter((p, i) => {
    const clave = String(i);
    return intento.respuestas?.[clave] !== undefined && fraccionEnIntento(p, intento, i) < 1 && intento.seguridad?.[clave] === true;
  }).length;

/** Intentos con respuestas cortas que la IA no pudo calificar (el docente debe calificarlas). */
export const cortasPorRevisar = (intento) =>
  Object.values(intento.respuestas_cortas || {}).filter((c) => c?.estado === 'pendiente').length;

export const formatearTiempo = (segundos) => {
  if (segundos == null) return '—';
  const s = Math.round(segundos);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const formatearFecha = (fecha) =>
  // El backend guarda UTC sin zona: se agrega 'Z' para mostrarla en la hora local
  new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(fecha) ? fecha : `${fecha}Z`).toLocaleString();

/** Descarga un CSV (abre bien en Excel: BOM + separador ';'). */
export function exportarResultadosCSV(examen, intentos, nombreClase = null) {
  const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const filas = [
    ['Estudiante', 'Correo', 'Fecha', 'Calificación (sobre 10)', 'Puntos obtenidos', 'Puntos totales', 'Tiempo (mm:ss)', 'Fuera de tiempo', 'Entrega automática', 'En papel'],
    ...intentos.map((i) => [
      i.nombre_estudiante, i.correo_estudiante, formatearFecha(i.fecha),
      i.calificacion.toFixed(1), i.puntos_obtenidos, i.puntos_totales, formatearTiempo(i.tiempo_segundos),
      i.fuera_de_tiempo ? 'Sí' : 'No',
      i.entrega_automatica ? 'Sí' : 'No',
      i.en_papel ? 'Sí' : 'No',
    ]),
  ];
  const csv = '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const limpiar = (texto) => texto.replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]/g, '');
  const sufijo = nombreClase ? `_${limpiar(nombreClase)}` : '';
  enlace.download = `Resultados_${limpiar(examen.nombre_examen || 'examen')}${sufijo}.csv`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}
