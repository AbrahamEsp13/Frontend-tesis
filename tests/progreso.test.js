import { describe, expect, it } from 'vitest';
import { pendiente, progresoPorMateria, SIN_MATERIA, tendencia, textoTendencia } from '../src/utils/progreso';

const intento = (id, examen, materia, calificacion, fecha) => ({
  id, cuestionario_id: examen, nombre_examen: `Examen ${examen}`, materia, calificacion, fecha,
});

describe('tendencia', () => {
  it('es el cambio promedio por evaluación', () => {
    expect(pendiente([6, 7, 8])).toBeCloseTo(1);
    expect(pendiente([8])).toBeNull();
  });

  it('distingue subir, bajar, seguir igual y no tener datos', () => {
    expect(tendencia([5, 7]).clave).toBe('subiendo');
    expect(tendencia([7, 5]).clave).toBe('bajando');
    expect(tendencia([7, 7.1]).clave).toBe('estable');
    expect(tendencia([7]).clave).toBe('sin_datos');
    expect(tendencia([]).clave).toBe('sin_datos');
  });

  it('se explica con palabras', () => {
    expect(textoTendencia(tendencia([5, 7]))).toBe('Subiendo (+2.0 por evaluación)');
    expect(textoTendencia(tendencia([7, 5]))).toBe('Bajando (−2.0 por evaluación)');
  });
});

describe('progreso por materia', () => {
  // Como llegan del backend: del más reciente al más antiguo
  const INTENTOS = [
    intento(5, 3, '  ', 10, '2026-12-05T10:00:00'),
    intento(4, 1, 'Física', 4, '2026-12-04T10:00:00'), // segundo intento del examen 1, peor que el primero
    intento(3, 2, 'Física', 5, '2026-12-03T10:00:00'),
    intento(1, 1, 'Física', 9, '2026-12-01T10:00:00'),
  ];

  it('cada examen cuenta una vez, con su mejor nota y la fecha en que lo presentó primero', () => {
    const { materias } = progresoPorMateria(INTENTOS);
    const fisica = materias.find((m) => m.materia === 'Física');
    expect(fisica.evaluaciones.map((e) => [e.cuestionarioId, e.calificacion, e.intentos, e.mejorIntentoId])).toEqual([[1, 9, 2, 1], [2, 5, 1, 3]]);
    expect(fisica.evaluaciones[0].fecha.toISOString()).toBe('2026-12-01T10:00:00.000Z');
    expect(fisica).toMatchObject({ promedio: 7, aprobadas: 1, tendencia: { clave: 'bajando' } });
  });

  it('pone primero la materia más reciente y agrupa las que no tienen', () => {
    const { materias, general } = progresoPorMateria(INTENTOS);
    expect(materias.map((m) => m.materia)).toEqual([SIN_MATERIA, 'Física']);
    expect(general).toMatchObject({ evaluaciones: 3, promedio: 8, aprobadas: 2 });
  });

  it('sin intentos no falla', () => {
    expect(progresoPorMateria([])).toMatchObject({ materias: [], general: { evaluaciones: 0, promedio: null } });
  });
});
