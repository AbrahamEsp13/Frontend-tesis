// Comunidad (4.4). Los niveles deben coincidir con NIVELES_EDUCATIVOS en el backend (comunidad.py).

export const NIVELES_EDUCATIVOS = [
  { valor: 'primaria', nombre: 'Primaria' },
  { valor: 'secundaria', nombre: 'Secundaria' },
  { valor: 'bachillerato', nombre: 'Bachillerato' },
  { valor: 'universidad', nombre: 'Universidad' },
  { valor: 'posgrado', nombre: 'Posgrado' },
  { valor: 'otro', nombre: 'Otro' },
];

export const nombreNivel = (valor) => NIVELES_EDUCATIVOS.find((n) => n.valor === valor)?.nombre ?? null;

export const ORDENES_COMUNIDAD = [
  { valor: 'recientes', nombre: 'Más recientes' },
  { valor: 'valorados', nombre: 'Mejor valorados' },
  { valor: 'clonados', nombre: 'Más usados' },
];

export const MAX_DESCRIPCION = 300; // = MAX_DESCRIPCION en comunidad.py

/** "1 copia", "3 copias". */
export const textoCopias = (n) => `${n} ${n === 1 ? 'copia' : 'copias'}`;
