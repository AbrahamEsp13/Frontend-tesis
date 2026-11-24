import { request } from './cliente';

/** Docente: sus clases (con código y conteos). Estudiante: las clases a las que pertenece. */
export const listarClases = async () => {
  const resultado = await request('/api/clases');
  return resultado?.data || [];
};

/** Docente. Devuelve { clase }. */
export const crearClase = ({ nombre, descripcion }) =>
  request('/api/clases', { method: 'POST', body: { nombre, descripcion } });

/** Docente. Devuelve { clase, estudiantes, cuestionarios }. */
export const detalleClase = (id) => request(`/api/clases/${id}`);

/** Docente: cambia nombre y descripción (el código se conserva). Devuelve { clase }. */
export const editarClase = (id, { nombre, descripcion }) =>
  request(`/api/clases/${id}`, { method: 'PUT', body: { nombre, descripcion } });

export const eliminarClase = (id) => request(`/api/clases/${id}`, { method: 'DELETE' });

/** Docente. Devuelve { codigo } (el anterior deja de funcionar). */
export const regenerarCodigo = (id) => request(`/api/clases/${id}/codigo`, { method: 'PUT' });

export const asignarCuestionario = (claseId, cuestionarioId) =>
  request(`/api/clases/${claseId}/cuestionarios/${cuestionarioId}`, { method: 'POST' });

export const quitarCuestionario = (claseId, cuestionarioId) =>
  request(`/api/clases/${claseId}/cuestionarios/${cuestionarioId}`, { method: 'DELETE' });

export const quitarEstudiante = (claseId, estudianteId) =>
  request(`/api/clases/${claseId}/estudiantes/${estudianteId}`, { method: 'DELETE' });

/** Estudiante. Devuelve { mensaje, clase }. */
export const unirseAClase = (codigo) =>
  request('/api/clases/unirse', { method: 'POST', body: { codigo } });

/** Estudiante. */
export const salirDeClase = (id) => request(`/api/clases/${id}/salir`, { method: 'DELETE' });
