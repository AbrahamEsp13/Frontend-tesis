import { request } from './cliente';

/**
 * 6.12 Racha de práctica e insignias del estudiante:
 * { racha: { actual, mejor, practico_hoy }, insignias: [{ id, tipo, icono, titulo, detalle, fecha, examen_id? }],
 *   siguientes: [{ tipo, icono, meta, actual, faltan, titulo }] }.
 */
export const obtenerLogros = () => request('/api/logros');
