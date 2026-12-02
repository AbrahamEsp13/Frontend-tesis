import { request } from './cliente';

// Banco de preguntas (4.9): las preguntas de todos los exámenes del docente, para combinarlas en uno nuevo.

/**
 * { preguntas: [{ cuestionario_id, pregunta_id, tipo, pregunta, opciones, respuesta_correcta,
 *   justificacion_pedagogica, puntuacion, fuente, valoracion, origen, examen: {id, nombre}, materia,
 *   documento, complejidad, fecha, respuestas, aciertos (0 a 1 o null), reportes, tambien_en }],
 *   examenes: [{ id, nombre, materia, documento }] }
 */
export const obtenerBanco = () => request('/api/banco');

/** Crea un borrador con las preguntas elegidas (en ese orden). Devuelve { id, num_preguntas }. */
export const crearExamenDesdeBanco = ({ nombre, materia, preguntas }) =>
  request('/api/banco/examen', {
    method: 'POST',
    body: {
      nombre_examen: nombre,
      materia: materia || null,
      preguntas: preguntas.map((p) => ({ cuestionario_id: p.cuestionario_id, pregunta_id: p.pregunta_id })),
    },
  });
