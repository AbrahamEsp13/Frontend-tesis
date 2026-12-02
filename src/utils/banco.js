// Banco de preguntas (4.9): filtros y orden (se aplican en el navegador).
import { tipoDe } from './tipos';

export const MAXIMO_PREGUNTAS = 100; // como MAXIMO_PREGUNTAS en banco.py
export const MAXIMO_HOJA = 80;       // preguntas que caben en la hoja de respuestas impresa (4.10)

export const CALIDADES = [
  { valor: 'sin_no_utiles', nombre: 'Sin las no útiles' },
  { valor: 'utiles', nombre: 'Solo las útiles' },
  { valor: 'sin_valorar', nombre: 'Sin valorar' },
  { valor: 'todas', nombre: 'Todas' },
];

export const ORDENES_BANCO = [
  { valor: 'valoracion', nombre: 'Mejor valoradas' },
  { valor: 'recientes', nombre: 'Exámenes recientes' },
  { valor: 'dificiles', nombre: 'Más difíciles para el grupo' },
  { valor: 'faciles', nombre: 'Más fáciles para el grupo' },
];

export const claveBanco = (p) => `${p.cuestionario_id}:${p.pregunta_id}`;

const sinAcentos = (texto) => (texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const utilidad = (p) => p.valoracion?.util;

export function filtrarBanco(preguntas, { busqueda = '', examen = '', materia = '', tipo = '', calidad = 'sin_no_utiles' } = {}) {
  const palabras = sinAcentos(busqueda).split(/\s+/).filter(Boolean);
  return preguntas.filter((p) => {
    if (examen && String(p.cuestionario_id) !== String(examen) && !p.tambien_en?.some((e) => String(e.id) === String(examen))) return false;
    if (materia && sinAcentos(p.materia) !== sinAcentos(materia)) return false;
    if (tipo && tipoDe(p) !== tipo) return false;
    if (calidad === 'sin_no_utiles' && utilidad(p) === false) return false;
    if (calidad === 'utiles' && utilidad(p) !== true) return false;
    if (calidad === 'sin_valorar' && utilidad(p) != null) return false;
    if (palabras.length) {
      const texto = sinAcentos([p.pregunta, ...(p.opciones || []), p.examen?.nombre, p.documento, p.materia].join(' '));
      if (!palabras.every((palabra) => texto.includes(palabra))) return false;
    }
    return true;
  });
}

const rangoValoracion = (p) => (utilidad(p) === true ? 0 : utilidad(p) == null ? 1 : 2);

/** Ordena una copia. 'recientes' respeta el orden del backend (examen más reciente primero). */
export function ordenarBanco(preguntas, orden) {
  const lista = preguntas.map((p, i) => ({ p, i }));
  const sinDatosAlFinal = (a, b, comparar) => {
    if (a.p.aciertos == null && b.p.aciertos == null) return a.i - b.i;
    if (a.p.aciertos == null) return 1;
    if (b.p.aciertos == null) return -1;
    return comparar(a.p.aciertos, b.p.aciertos) || a.i - b.i;
  };
  if (orden === 'valoracion') {
    // Útiles primero; a igual valoración, menos reportes y con más respuestas
    lista.sort((a, b) => rangoValoracion(a.p) - rangoValoracion(b.p) || a.p.reportes - b.p.reportes || b.p.respuestas - a.p.respuestas || a.i - b.i);
  } else if (orden === 'dificiles') {
    lista.sort((a, b) => sinDatosAlFinal(a, b, (x, y) => x - y));
  } else if (orden === 'faciles') {
    lista.sort((a, b) => sinDatosAlFinal(a, b, (x, y) => y - x));
  }
  return lista.map(({ p }) => p);
}

/** Materias distintas (sin repetir variantes con acentos o mayúsculas). */
export function materiasDe(examenes) {
  const vistas = new Map();
  examenes.forEach((e) => {
    if (e.materia && !vistas.has(sinAcentos(e.materia))) vistas.set(sinAcentos(e.materia), e.materia);
  });
  return [...vistas.values()].sort((a, b) => a.localeCompare(b));
}

/** La materia común de la selección (para proponerla al crear el examen). */
export function materiaComun(seleccion) {
  const materias = [...new Set(seleccion.map((p) => p.materia).filter(Boolean))];
  return materias.length === 1 ? materias[0] : '';
}
