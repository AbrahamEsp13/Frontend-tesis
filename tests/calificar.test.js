import { describe, expect, it } from 'vitest';
import { puntosDePregunta, todasRespondidas } from '../src/utils/calificar';
import { fraccionEnIntento, estadoCorta } from '../src/utils/tipos';
import {
  agruparPorExamen, analisisDePreguntas, estadisticasPorPregunta, filtrarPorClase, resumenGeneral, resumenPorEstudiante,
  SIN_CLASE, TODAS_LAS_CLASES,
} from '../src/utils/estadisticas';

const OPCION = { pregunta: 'p', opciones: ['a', 'b', 'c'], respuesta_correcta: 'a' };
const CORTA = { tipo: 'respuesta_corta', pregunta: 'p', opciones: [], respuesta_correcta: 'modelo' };

describe('entrega', () => {
  it('sin puntuación, la pregunta vale 1', () => {
    expect(puntosDePregunta({})).toBe(1);
    expect(puntosDePregunta({ puntuacion: '2.5' })).toBe(2.5);
  });

  it('exige todas las respuestas y no cuenta una en blanco', () => {
    expect(todasRespondidas([OPCION, CORTA], { 0: 'a', 1: 'algo' })).toBe(true);
    expect(todasRespondidas([OPCION, CORTA], { 0: 'a', 1: '   ' })).toBe(false);
    expect(todasRespondidas([OPCION, CORTA], { 1: 'algo' })).toBe(false);
  });
});

describe('cuánto vale una respuesta', () => {
  it('de opción: todo o nada', () => {
    expect(fraccionEnIntento(OPCION, { respuestas: { 0: 'a' } }, 0)).toBe(1);
    expect(fraccionEnIntento(OPCION, { respuestas: { 0: 'b' } }, 0)).toBe(0);
    expect(fraccionEnIntento(OPCION, { respuestas: {} }, 0)).toBe(0);
  });

  it('corta: el puntaje que se le dio, 0 si está pendiente', () => {
    expect(fraccionEnIntento(CORTA, { respuestas: { 0: 'x' }, respuestas_cortas: { 0: { puntaje: 0.5 } } }, 0)).toBe(0.5);
    expect(fraccionEnIntento(CORTA, { respuestas: { 0: 'x' }, respuestas_cortas: { 0: { puntaje: null, estado: 'pendiente' } } }, 0)).toBe(0);
  });

  it('manda la revisión que aceptó el docente, entre 0 y 1', () => {
    expect(fraccionEnIntento(OPCION, { respuestas: { 0: 'b' }, ajustes: { 0: { puntaje: 1 } } }, 0)).toBe(1);
    expect(fraccionEnIntento(OPCION, { respuestas: { 0: 'a' }, ajustes: { 0: { puntaje: 0 } } }, 0)).toBe(0);
    expect(fraccionEnIntento(OPCION, { respuestas: {}, ajustes: { 0: { puntaje: 7 } } }, 0)).toBe(1);
  });

  it('nombra el estado de una respuesta corta', () => {
    expect(estadoCorta({ estado: 'oculta' })).toBeNull();
    expect(estadoCorta({ estado: 'pendiente' }).texto).toBe('Por revisar');
    expect(estadoCorta({ puntaje: 0.5 }).texto).toBe('Parcialmente correcta');
    expect(estadoCorta({ puntaje: 0, estado: 'vacia' }).texto).toBe('Sin respuesta');
  });
});

const intento = (id, estudiante, calificacion, extra = {}) => ({
  id, estudiante_id: estudiante, nombre_estudiante: `E${estudiante}`, cuestionario_id: 1, calificacion,
  fecha: `2026-12-0${id}T10:00:00`, respuestas: {}, ...extra,
});

describe('resultados del grupo', () => {
  it('el promedio y los aprobados usan el mejor intento de cada estudiante', () => {
    const intentos = [intento(1, 1, 4, { tiempo_segundos: 60 }), intento(2, 1, 8), intento(3, 2, 5, { tiempo_segundos: 120 })];
    const estudiantes = resumenPorEstudiante(intentos);
    expect(estudiantes[0]).toMatchObject({ estudianteId: 1, mejor: { id: 2 }, ultimo: { id: 2 } });
    expect(resumenGeneral(intentos, estudiantes)).toEqual({
      totalIntentos: 3, totalEstudiantes: 2, promedio: 6.5, aprobados: 1, tiempoPromedio: 90,
    });
  });

  it('sin intentos no divide entre cero', () => {
    expect(resumenGeneral([], [])).toMatchObject({ promedio: null, aprobados: 0, tiempoPromedio: null });
  });

  it('filtra por clase', () => {
    const intentos = [intento(1, 1, 5, { clase_ids: [3] }), intento(2, 2, 5, { clase_ids: [] }), intento(3, 3, 5)];
    const ids = (filtro) => filtrarPorClase(intentos, filtro).map((i) => i.id);
    expect(ids(TODAS_LAS_CLASES)).toEqual([1, 2, 3]);
    expect(ids('3')).toEqual([1]); // el <select> entrega texto
    expect(ids(SIN_CLASE)).toEqual([2, 3]);
  });

  it('por pregunta: aciertos, distractor más elegido y seguridad', () => {
    const [est] = estadisticasPorPregunta([OPCION], [
      { respuestas: { 0: 'a' }, seguridad: { 0: true } },
      { respuestas: { 0: 'b' }, seguridad: { 0: true } },
      { respuestas: { 0: 'b' }, seguridad: { 0: false } },
      { respuestas: {} }, // no la respondió
    ]);
    expect(est).toEqual({
      respondidas: 3, aciertos: 1, porcentaje: 33, distractor: { opcion: 'b', veces: 2 },
      erroresSeguros: 1, erroresAdivinando: 1, conSeguridad: 3,
    });
  });

  it('detecta una pregunta que fallan los mejores, y no opina con pocos estudiantes', () => {
    // Los 2 mejores la fallan y los 2 peores la aciertan
    const grupo = ['b', 'b', 'a', 'b', 'a', 'a'].map((r, i) => ({ mejor: intento(i + 1, i, 10 - i, { respuestas: { 0: r } }) }));
    expect(analisisDePreguntas([OPCION], grupo)[0]).toEqual({ discriminacion: -1, pocoDiscriminante: true, distractoresMuertos: ['c'] });
    expect(analisisDePreguntas([OPCION], grupo.slice(0, 5))[0].discriminacion).toBeNull();
  });

  it('agrupa los intentos de un estudiante por examen', () => {
    const [grupo] = agruparPorExamen([intento(3, 1, 6), intento(2, 1, 9), intento(1, 1, 3)]);
    expect([grupo.ultimo.id, grupo.mejor.id, grupo.intentos.length]).toEqual([3, 2, 3]);
  });
});
