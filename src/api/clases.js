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

/** 5.13: cambia números de lista: { id del estudiante: número (1 a 99) o null }. Devuelve el detalle. */
export const cambiarNumerosLista = (claseId, numeros) =>
  request(`/api/clases/${claseId}/numeros`, { method: 'PUT', body: { numeros } });

/** 6.10: ajustes de un estudiante (tiempo extra, letra grande, lectura en voz alta) para todos los exámenes del docente. */
export const guardarAjustes = (claseId, estudianteId, ajustes) =>
  request(`/api/clases/${claseId}/estudiantes/${estudianteId}/ajustes`, { method: 'PUT', body: ajustes });

/** 5.13: numera la lista por orden alfabético. Devuelve el detalle. */
export const numerarAlfabeticamente = (claseId) =>
  request(`/api/clases/${claseId}/numeros/alfabetico`, { method: 'POST' });

/** Estudiante. Devuelve { mensaje, clase }. */
export const unirseAClase = (codigo) =>
  request('/api/clases/unirse', { method: 'POST', body: { codigo } });

/** 6.9 Estudiante: la clase que abre un código (enlace del QR). Devuelve { clase, ya_inscrito }. */
export const claseConCodigo = (codigo) => request(`/api/clases/codigo/${encodeURIComponent(codigo)}`);

/** Estudiante. */
export const salirDeClase = (id) => request(`/api/clases/${id}/salir`, { method: 'DELETE' });
