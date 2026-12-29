import { request } from './cliente';

// El backend identifica al usuario por el token: ninguna función envía usuario_id.

/** Docente: sus exámenes. Estudiante: los publicados. Devuelve un arreglo. */
export const listarCuestionarios = async () => {
  const resultado = await request('/api/cuestionarios');
  return resultado?.data || [];
};

// ---------- Comunidad (4.4) ----------

/**
 * Docente: exámenes compartidos. Filtros opcionales: { q, materia, nivel, complejidad, orden }.
 * Devuelve { data, materias (todas, para el filtro), total_compartidos }.
 */
export const listarComunidad = async (filtros = {}) => {
  const parametros = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor));
  const consulta = parametros.toString();
  const resultado = await request(`/api/comunidad/cuestionarios${consulta ? `?${consulta}` : ''}`);
  return { data: resultado?.data || [], materias: resultado?.materias || [], total: resultado?.total_compartidos ?? 0 };
};

/** Docente: un examen de la comunidad con sus preguntas (con clave) para revisarlo antes de clonarlo. */
export const verExamenComunidad = (id) => request(`/api/comunidad/cuestionarios/${id}`);

/** Docente: 1 a 5 estrellas a un examen de otro docente (null la quita). Devuelve { valoracion }. */
export const valorarExamenComunidad = (id, estrellas) =>
  request(`/api/comunidad/cuestionarios/${id}/valoracion`, { method: 'PUT', body: { estrellas } });

/**
 * Genera un examen con la IA. `paginaInicio` y `paginaFin` (opcionales) limitan el PDF a esas páginas;
 * `tema` (opcional) enfoca las preguntas en ese tema (422 si no aparece en el documento).
 * Fase 3: en vez de `archivo`, `documentoId` de un documento ya analizado (api/documentos), con
 * `capitulos` (índices) opcionales. 404 si el análisis caducó.
 * Devuelve, entre otros, { creditos_disponibles, pagina_inicio, pagina_fin, paginas_totales, tema, capitulos }.
 */
export const generarCuestionario = ({
  archivo, documentoId, capitulos, numPreguntas, nombreExamen, materia, complejidad, tipos, paginaInicio, paginaFin, tema,
}) => {
  const formData = new FormData();
  if (documentoId) formData.append('documento_id', documentoId);
  else formData.append('archivo', archivo);
  if (capitulos?.length) formData.append('capitulos', capitulos.join(','));
  if (tema?.trim()) formData.append('tema', tema.trim());
  if (paginaInicio) formData.append('pagina_inicio', paginaInicio);
  if (paginaFin) formData.append('pagina_fin', paginaFin);
  if (complejidad) formData.append('complejidad', complejidad);
  if (tipos?.length) formData.append('tipos', tipos.join(','));
  formData.append('nombre_examen', nombreExamen);
  formData.append('materia', materia);
  formData.append('num_preguntas', numPreguntas);
  return request('/api/generar-cuestionario', { method: 'POST', body: formData });
};

/** Guarda las preguntas. Devuelve { preguntas_json } con los ids de las opciones asignados por el backend. */
export const actualizarPreguntas = (id, preguntas) =>
  request(`/api/cuestionarios/${id}`, { method: 'PUT', body: { preguntas_json: preguntas } });

/** Publica y, si se envían `claseIds`, deja el examen asignado exactamente a esas clases. */
export const publicarCuestionario = (id, claseIds) =>
  request(`/api/cuestionarios/${id}/publicar`, {
    method: 'PUT',
    body: claseIds ? { clases: claseIds } : undefined,
  });

/** Docente: ids de las clases a las que está asignado el cuestionario. */
export const clasesDeCuestionario = async (id) => {
  const resultado = await request(`/api/cuestionarios/${id}/clases`);
  return resultado?.clases || [];
};

export const despublicarCuestionario = (id) =>
  request(`/api/cuestionarios/${id}/despublicar`, { method: 'PUT' });

/** Comparte en la comunidad (o actualiza los datos): { materia, nivelEducativo, descripcion }. */
export const compartirCuestionario = (id, { materia, nivelEducativo, descripcion } = {}) =>
  request(`/api/cuestionarios/${id}/compartir`, {
    method: 'PUT',
    body: { materia, nivel_educativo: nivelEducativo || null, descripcion },
  });

/** Lo retira de la comunidad (las copias ya hechas se conservan). */
export const dejarDeCompartir = (id) =>
  request(`/api/cuestionarios/${id}/compartir`, { method: 'DELETE' });

export const eliminarCuestionario = (id) =>
  request(`/api/cuestionarios/${id}`, { method: 'DELETE' });

/**
 * Estudiante: entrega sus respuestas ({ índice: id de la opción }). El backend califica y guarda el intento.
 * Devuelve { intento, respuestas_correctas }; `intento.respuestas` vuelve con los textos de las opciones.
 */
export const entregarIntento = (id, { respuestas, tiempoSegundos, seguridad = {}, inicioId = null }) =>
  request(`/api/cuestionarios/${id}/intentos`, {
    method: 'POST',
    body: { respuestas, tiempo_segundos: tiempoSegundos, seguridad, inicio_id: inicioId },
  });

/**
 * Estudiante: registra el inicio de la evaluación (o retoma el que tiene en curso).
 * Devuelve { inicio_id, reanudado, segundos_transcurridos, segundos_restantes (null = sin límite), configuracion }.
 * Falla con 403 si el examen cerró o no le quedan intentos.
 */
export const iniciarIntento = (id) => request(`/api/cuestionarios/${id}/inicio`, { method: 'POST' });

/**
 * Estudiante: guarda las respuestas en curso de un inicio ({ índice: id de opción }).
 * Al retomar, POST .../inicio las devuelve en `borrador`. Falla con 409 si ya se entregó o se acabó el tiempo.
 */
export const guardarBorrador = (inicioId, { respuestas, seguridad }, { keepalive = false } = {}) =>
  request(`/api/inicios/${inicioId}/borrador`, { method: 'PUT', body: { respuestas, seguridad }, keepalive });

/**
 * Docente: fecha límite (ISO), tiempo límite (minutos), intentos máximos (null = sin límite) y
 * cuándo ve el estudiante las respuestas. Devuelve { configuracion }.
 */
export const configurarCuestionario = (id, { fechaLimite, tiempoLimite, intentosMaximos, mostrarRespuestas, barajarPreguntas = false, barajarOpciones = false, preguntasEquivalentes = false, guiaEstudio = false, posicionGrupo = false }) =>
  request(`/api/cuestionarios/${id}/configuracion`, {
    method: 'PUT',
    body: {
      fecha_limite: fechaLimite, tiempo_limite: tiempoLimite,
      intentos_maximos: intentosMaximos, mostrar_respuestas: mostrarRespuestas,
      barajar_preguntas: barajarPreguntas, barajar_opciones: barajarOpciones,
      preguntas_equivalentes: preguntasEquivalentes,
      guia_estudio: guiaEstudio, // 6.3
      posicion_grupo: posicionGrupo, // 6.13
    },
  });

/**
 * Docente (2.6): estado de las versiones equivalentes del examen.
 * Devuelve { total, listas, desactualizadas, estados: { id de pregunta: 'lista' | 'desactualizada' | 'sin' } }.
 */
export const estadoVariantes = (id) => request(`/api/cuestionarios/${id}/variantes`);

/**
 * Docente (2.6): genera versiones equivalentes. Sin ids, las que faltan (hasta 10 por llamada, 1 crédito);
 * con el id de una sola pregunta, la regenera con el cupo diario de regeneraciones.
 * Devuelve el estado más { generadas, sin_generar, pendientes, preguntas_json, creditos_disponibles, regeneraciones_restantes }.
 */
export const generarVariantes = (id, preguntaIds = null) =>
  request(`/api/cuestionarios/${id}/variantes`, { method: 'POST', body: preguntaIds ? { pregunta_ids: preguntaIds } : {} });

/** Docente (2.6): quita la versión equivalente de una pregunta. Devuelve el estado más { preguntas_json }. */
export const quitarVariante = (id, preguntaId) =>
  request(`/api/cuestionarios/${id}/preguntas/${preguntaId}/variantes`, { method: 'DELETE' });

/** Estudiante: sus intentos (más reciente primero), con nombre y materia del examen. */
export const misIntentos = async () => {
  const resultado = await request('/api/intentos/mios');
  return resultado?.data || [];
};

/** Revisión de un intento entregado. Devuelve { intento, examen } (examen con clave y retroalimentación). */
export const revisarIntento = (intentoId) => request(`/api/intentos/${intentoId}`);

/**
 * Docente: intentos de los estudiantes en uno de sus cuestionarios.
 * Devuelve { intentos, clases, reportes }: `clases` son las clases a las que está asignado y cada
 * intento trae `clase_ids` (las de esas clases en las que el estudiante está inscrito).
 * `reportes` son las preguntas que los estudiantes marcaron como problemáticas.
 * `practicas` = { "<estudiante_id>": prácticas adaptativas terminadas } (solo el conteo).
 */
export const listarIntentos = async (id) => {
  const resultado = await request(`/api/cuestionarios/${id}/intentos`);
  return {
    intentos: resultado?.data || [], clases: resultado?.clases || [], reportes: resultado?.reportes || [],
    practicas: resultado?.practicas || {},
  };
};

/** Docente: califica o corrige una respuesta corta (puntaje 0, 0.5 o 1). Devuelve { intento } recalculado. */
export const corregirRespuestaCorta = (intentoId, indice, { puntaje, comentario }) =>
  request(`/api/intentos/${intentoId}/respuestas-cortas/${indice}`, { method: 'PUT', body: { puntaje, comentario } });

/** Estudiante: reporta una pregunta de un intento propio. motivo: ver utils/reportes.js. */
export const reportarPregunta = (intentoId, { pregunta, motivo, comentario }) =>
  request(`/api/intentos/${intentoId}/reportes`, { method: 'POST', body: { pregunta, motivo, comentario } });

/** Docente: descarta un reporte de una pregunta de su examen. */
export const descartarReporte = (cuestionarioId, reporteId) =>
  request(`/api/cuestionarios/${cuestionarioId}/reportes/${reporteId}`, { method: 'DELETE' });

/**
 * Docente: pide a la IA otra versión de una pregunta (tal como está en el editor). No guarda nada.
 * motivo: 'ambigua' | 'demasiado_facil' | 'demasiado_dificil' | 'fuera_del_tema' | 'clave_incorrecta' | null.
 * Devuelve { pregunta, regeneraciones_restantes }.
 */
export const regenerarPregunta = (cuestionarioId, pregunta, { motivo = null, indicaciones = null } = {}) =>
  request(`/api/cuestionarios/${cuestionarioId}/regenerar-pregunta`, {
    method: 'POST',
    body: {
      pregunta: {
        pregunta: pregunta.pregunta,
        opciones: pregunta.opciones,
        respuesta_correcta: pregunta.respuesta_correcta,
        justificacion_pedagogica: pregunta.justificacion_pedagogica,
        puntuacion: pregunta.puntuacion,
        fuente: pregunta.fuente ?? null,
        tipo: pregunta.tipo ?? null, // 4.2: la nueva es del mismo tipo
      },
      motivo,
      indicaciones,
    },
  });

/**
 * Docente: valora una pregunta generada (util: true/false, o null para quitar). Devuelve { valoracion }.
 * `referencia`: el id de la pregunta ("pr_...") o, si aún no tiene, su posición.
 */
export const valorarPregunta = (cuestionarioId, referencia, { util, motivo = null }) =>
  request(`/api/cuestionarios/${cuestionarioId}/preguntas/${encodeURIComponent(referencia)}/valoracion`, { method: 'PUT', body: { util, motivo } });

/** Docente: calidad de las preguntas generadas en sus exámenes ({ total, por_complejidad }). */
export const estadisticasGenerador = () => request('/api/estadisticas/generador');

/** La copia queda a nombre del docente del token. Devuelve { id } de la copia. */
export const clonarCuestionario = (id) =>
  request(`/api/cuestionarios/${id}/clonar`, { method: 'POST' });

// ---------- Calificar con foto (4.10) ----------

/** Docente: estudiantes de las clases del examen ({ estudiantes, se_puede_leer, versiones: ['A', 'B', ...] }). */
export const estudiantesParaHojas = (id) => request(`/api/cuestionarios/${id}/hojas/estudiantes`);

/**
 * Docente: lee la foto de una hoja de respuestas. No guarda nada.
 * Devuelve { lectura: [{ pregunta, indice_original, indice, opcion, estado, rellenos }], vista (imagen de control),
 * por_revisar, version, version_sin_leer, preguntas_json (como se imprimieron en esa versión) }.
 * `version` (2.6) obliga a leerla con esa versión impresa (si el docente la corrige).
 */
export const leerHoja = (id, foto, version = null) => {
  const formData = new FormData();
  formData.append('foto', foto, foto.name || 'hoja.jpg');
  if (version) formData.append('version', version);
  return request(`/api/cuestionarios/${id}/hojas/leer`, { method: 'POST', body: formData });
};

/**
 * Docente: registra el intento en papel. respuestas = { posición en la hoja: índice de opción en la hoja | null }
 * (en la versión A, la posición es el índice original).
 */
export const registrarHoja = (id, { estudianteId, respuestas, cortas = {}, version = 'A' }) =>
  request(`/api/cuestionarios/${id}/hojas/registrar`, { method: 'POST', body: { estudiante_id: estudianteId, respuestas, cortas, version } });

// ---------- Versiones impresas (2.6) ----------

/**
 * Docente: las versiones impresas del examen. Devuelve { configuracion, fecha, versiones: [{ letra, preguntas_json }] }
 * (la A es el original; cada pregunta en el orden impreso, con su clave e `indice_original`).
 */
export const versionesImpresas = (id) => request(`/api/cuestionarios/${id}/versiones-impresas`);

/** Docente: crea versiones nuevas (reemplaza las anteriores). cantidad = 1 las quita. Devuelve lo mismo que arriba. */
export const crearVersionesImpresas = (id, { cantidad, barajarPreguntas, barajarOpciones, equivalentes, seleccion = null }) =>
  request(`/api/cuestionarios/${id}/versiones-impresas`, {
    method: 'PUT',
    body: { cantidad, barajar_preguntas: barajarPreguntas, barajar_opciones: barajarOpciones, equivalentes, seleccion },
  });
