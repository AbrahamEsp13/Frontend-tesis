// Motivos para reportar una pregunta (deben coincidir con `Motivo` en el backend: reportes.py).

export const MOTIVOS_REPORTE = [
  { valor: 'clave_incorrecta', texto: 'La respuesta marcada como correcta está mal' },
  { valor: 'ambigua', texto: 'La pregunta es ambigua o tiene más de una respuesta' },
  { valor: 'fuera_del_tema', texto: 'No viene en el material' },
  { valor: 'otro', texto: 'Otro motivo' },
];

export const textoMotivo = (valor) => MOTIVOS_REPORTE.find((m) => m.valor === valor)?.texto ?? valor;
