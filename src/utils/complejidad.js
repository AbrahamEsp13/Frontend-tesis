// Niveles de complejidad del generador IA (deben coincidir con COMPLEJIDADES en el backend: generacion.py).

export const COMPLEJIDAD_PREDETERMINADA = 'equilibrado';

export const COMPLEJIDADES = [
  {
    valor: 'basico',
    nombre: 'Básico',
    icono: 'menu_book',
    descripcion: 'Conceptos y memorización: definiciones y datos explícitos del texto.',
  },
  {
    valor: 'equilibrado',
    nombre: 'Equilibrado',
    icono: 'balance',
    descripcion: 'Mezcla de conceptos y definiciones con preguntas que piden explicar, aplicar o relacionar ideas.',
  },
  {
    valor: 'avanzado',
    nombre: 'Avanzado',
    icono: 'psychology',
    descripcion: 'Casos y situaciones que exigen aplicar, comparar y juzgar con base en el texto.',
  },
];

/** Datos del nivel (o null si el valor no existe, p. ej. exámenes anteriores a esta función). */
export const buscarComplejidad = (valor) => COMPLEJIDADES.find((c) => c.valor === valor) ?? null;
