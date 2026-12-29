import { request } from './cliente';

// 6.4 Mapa de temas débiles: los errores del estudiante en un examen, agrupados por tema (si la guía de
// estudio está activa) o por página del material. Cada pregunta cuenta según su último intento.
// Devuelve { examen, agrupado_por: 'tema' | 'pagina', guia_activa, ultimo_intento_id, intentos, preguntas,
// falladas, grupos: [{ tipo: 'tema' | 'pagina' | 'sin_fuente', titulo, nivel: 'repasar' | 'reforzar' | 'bien',
// total, falladas, porcentaje, paginas, errores: [{ pregunta, cita, pagina, pagina_fin }], errores_ocultos }] },
// del grupo más débil al más fuerte.
export const verTemasDebiles = (examenId) => request(`/api/cuestionarios/${examenId}/temas-debiles`);
