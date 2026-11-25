import { request } from './cliente';

// El backend identifica al usuario por el token: ninguna función envía usuario_id.

/** Docente: sus exámenes. Estudiante: los publicados. Devuelve un arreglo. */
export const listarCuestionarios = async () => {
  const resultado = await request('/api/cuestionarios');
  return resultado?.data || [];
};

export const listarComunidad = async () => {
  const resultado = await request('/api/comunidad/cuestionarios');
  return resultado?.data || [];
};

export const generarCuestionario = ({ archivo, numPreguntas, nombreExamen, materia, complejidad }) => {
  const formData = new FormData();
  if (complejidad) formData.append('complejidad', complejidad);
  formData.append('nombre_examen', nombreExamen);
  formData.append('materia', materia);
  formData.append('archivo', archivo);
  formData.append('num_preguntas', numPreguntas);
  return request('/api/generar-cuestionario', { method: 'POST', body: formData });
};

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

export const compartirCuestionario = (id) =>
  request(`/api/cuestionarios/${id}/compartir`, { method: 'PUT' });

export const eliminarCuestionario = (id) =>
  request(`/api/cuestionarios/${id}`, { method: 'DELETE' });

/**
 * Estudiante: entrega sus respuestas. El backend califica y guarda el intento.
 * Devuelve { intento, respuestas_correctas }.
 */
export const entregarIntento = (id, { respuestas, tiempoSegundos, seguridad = {} }) =>
  request(`/api/cuestionarios/${id}/intentos`, {
    method: 'POST',
    body: { respuestas, tiempo_segundos: tiempoSegundos, seguridad },
  });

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
 */
export const listarIntentos = async (id) => {
  const resultado = await request(`/api/cuestionarios/${id}/intentos`);
  return { intentos: resultado?.data || [], clases: resultado?.clases || [], reportes: resultado?.reportes || [] };
};

/** Estudiante: reporta una pregunta de un intento propio. motivo: ver utils/reportes.js. */
export const reportarPregunta = (intentoId, { pregunta, motivo, comentario }) =>
  request(`/api/intentos/${intentoId}/reportes`, { method: 'POST', body: { pregunta, motivo, comentario } });

/** Docente: descarta un reporte de una pregunta de su examen. */
export const descartarReporte = (cuestionarioId, reporteId) =>
  request(`/api/cuestionarios/${cuestionarioId}/reportes/${reporteId}`, { method: 'DELETE' });

/** Docente: valora una pregunta generada (util: true/false, o null para quitar). Devuelve { valoracion }. */
export const valorarPregunta = (cuestionarioId, indice, { util, motivo = null }) =>
  request(`/api/cuestionarios/${cuestionarioId}/preguntas/${indice}/valoracion`, { method: 'PUT', body: { util, motivo } });

/** Docente: calidad de las preguntas generadas en sus exámenes ({ total, por_complejidad }). */
export const estadisticasGenerador = () => request('/api/estadisticas/generador');

/** La copia queda a nombre del docente del token. */
export const clonarCuestionario = (id) =>
  request(`/api/cuestionarios/${id}/clonar`, { method: 'POST' });
