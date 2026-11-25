import { request } from './cliente';

/**
 * Docente: resumen para la pantalla de inicio.
 * { entregas_recientes, borradores, publicados_sin_clase, clases, reportes, total_examenes }.
 */
export const resumenDocente = () => request('/api/docente/resumen');
