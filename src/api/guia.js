import { request } from './cliente';

// 6.3 Guía de estudio: resumen por temas del material del examen, sin preguntas ni respuestas.
// Devuelven { examen, guia: { introduccion, temas: [{ titulo, resumen, ideas_clave, paginas }], fecha } };
// al docente, además, { activa, regeneraciones_restantes }.

/** La primera vez se genera con la IA (tarda unos segundos). */
export const verGuia = (examenId) => request(`/api/cuestionarios/${examenId}/guia`);

/** Docente: otra redacción de la guía (límite diario). */
export const regenerarGuia = (examenId) => request(`/api/cuestionarios/${examenId}/guia/regenerar`, { method: 'POST' });
