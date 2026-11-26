import { request } from './cliente';

// Formatos de impresión del docente (4.5): encabezados de hoja con logos y datos de la escuela.
// formato = { id, nombre, datos: { escuela, lineas, mostrar, campos, instrucciones, pie },
//             logo_izquierdo, logo_derecho, predeterminado }

export const listarFormatos = async () => (await request('/api/formatos'))?.formatos ?? [];

const cuerpo = ({ nombre, datos, logo_izquierdo: izquierdo, logo_derecho: derecho, predeterminado }) => ({
  nombre, datos, logo_izquierdo: izquierdo || null, logo_derecho: derecho || null, predeterminado: !!predeterminado,
});

export const crearFormato = async (formato) =>
  (await request('/api/formatos', { method: 'POST', body: cuerpo(formato) })).formato;

export const actualizarFormato = async (id, formato) =>
  (await request(`/api/formatos/${id}`, { method: 'PUT', body: cuerpo(formato) })).formato;

export const duplicarFormato = async (id) =>
  (await request(`/api/formatos/${id}/duplicar`, { method: 'POST' })).formato;

export const eliminarFormato = (id) => request(`/api/formatos/${id}`, { method: 'DELETE' });
