import { request } from './cliente';

/**
 * Documentos largos (fase 3): el backend lee el PDF una vez y lo guarda 24 horas.
 * Devuelve { documento_id, estado, error, nombre_archivo, paginas_totales, paginas_sin_texto,
 *            capitulos: [{ indice, titulo, nivel, pagina_inicio, pagina_fin }], origen_capitulos, expira }.
 * 4.3: el análisis corre en segundo plano. La respuesta llega con estado 'procesando' (ya trae
 * paginas_totales) y hay que consultar obtenerDocumento hasta que sea 'listo' o 'error'.
 * Si se sube el mismo PDF otra vez, devuelve el mismo análisis.
 */
export const analizarDocumento = (archivo) => {
  const formData = new FormData();
  formData.append('archivo', archivo);
  return request('/api/documentos', { method: 'POST', body: formData });
};

export const obtenerDocumento = (documentoId) => request(`/api/documentos/${encodeURIComponent(documentoId)}`);
