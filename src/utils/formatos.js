// Formatos de impresión (4.5): valores y textos compartidos por el editor y la impresión.

/** Campos que llena el alumno (deben coincidir con Campo en el backend: formatos.py). */
export const CAMPOS_ALUMNO = [
  { valor: 'nombre', texto: 'Nombre', ancho: 'completo' },
  { valor: 'grupo', texto: 'Grupo' },
  { valor: 'numero_lista', texto: 'No. de lista' },
  { valor: 'fecha', texto: 'Fecha' },
  { valor: 'calificacion', texto: 'Calificación', recuadro: true },
  { valor: 'firma_tutor', texto: 'Firma del padre o tutor', ancho: 'completo' },
];

export const DATOS_EXAMEN = [
  { valor: 'titulo', texto: 'Título del examen' },
  { valor: 'materia', texto: 'Materia' },
  { valor: 'docente', texto: 'Nombre del docente' },
  { valor: 'puntos', texto: 'Valor total en puntos' },
];

export const TAMANOS = [
  { valor: 'carta', texto: 'Carta', css: 'letter' },
  { valor: 'oficio', texto: 'Oficio', css: '216mm 340mm' },
];

/** Un formato nuevo, con valores razonables. */
export const formatoNuevo = () => ({
  id: null,
  nombre: '',
  predeterminado: false,
  logo_izquierdo: null,
  logo_derecho: null,
  datos: {
    escuela: '',
    lineas: [],
    mostrar: { titulo: true, materia: true, docente: true, puntos: true },
    campos: ['nombre', 'grupo', 'fecha', 'calificacion'],
    instrucciones: '',
    pie: '',
  },
});

/** "Hoja blanca": sin escuela ni logos; solo título, materia y los campos básicos del alumno. */
export const HOJA_BLANCA = {
  ...formatoNuevo(),
  id: 'blanca',
  nombre: 'Hoja blanca',
  datos: { ...formatoNuevo().datos, mostrar: { titulo: true, materia: true, docente: false, puntos: true } },
};
