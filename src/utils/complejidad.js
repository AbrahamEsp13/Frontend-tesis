// Niveles de complejidad del generador IA (deben coincidir con COMPLEJIDADES en el backend: generacion.py).

export const COMPLEJIDAD_PREDETERMINADA = 'equilibrado';

export const COMPLEJIDADES = [
  {
    valor: 'basico',
    nombre: 'Básico',
    icono: 'menu_book',
    descripcion: 'Conceptos y memorización: definiciones y datos explícitos del texto.',
    bloom: 'Recordar · Comprender',
  },
  {
    valor: 'equilibrado',
    nombre: 'Equilibrado',
    icono: 'balance',
    descripcion: 'Mezcla de memoria, comprensión, aplicación y análisis.',
    bloom: 'Todos los niveles de Bloom',
  },
  {
    valor: 'avanzado',
    nombre: 'Avanzado',
    icono: 'psychology',
    descripcion: 'Casos y situaciones que exigen aplicar, analizar y evaluar.',
    bloom: 'Aplicar · Analizar · Evaluar',
  },
];

/** Datos del nivel (o null si el valor no existe, p. ej. exámenes anteriores a esta función). */
export const buscarComplejidad = (valor) => COMPLEJIDADES.find((c) => c.valor === valor) ?? null;
