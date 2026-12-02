// Motivos por los que una pregunta generada no es útil (deben coincidir con MOTIVOS en el backend: valoraciones.py).

export const MOTIVOS_VALORACION = [
  { valor: 'ambigua', texto: 'Ambigua' },
  { valor: 'fuera_del_tema', texto: 'Fuera del tema' },
  { valor: 'clave_incorrecta', texto: 'Clave incorrecta' },
  { valor: 'demasiado_facil', texto: 'Demasiado fácil' },
  { valor: 'otro', texto: 'Otro' },
];

/** Las preguntas agregadas a mano no se valoran (no las generó la IA). */
// Tampoco las copiadas del banco (4.9): su valoración es la de la pregunta original
export const esGenerada = (pregunta) => pregunta.origen !== 'manual' && pregunta.origen !== 'banco';
