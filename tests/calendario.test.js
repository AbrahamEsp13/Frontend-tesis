import { describe, expect, it } from 'vitest';
import {
  diasDeSemana, esUrgente, estadoEvaluacion, evaluacionesDelCalendario, inicioDeSemana, mismoDia, textoRestante,
} from '../src/utils/calendario';

const AHORA = new Date(2026, 11, 9, 12, 0);
const en = (minutos) => new Date(AHORA.getTime() + minutos * 60000);

describe('semana', () => {
  it('empieza en lunes, también si el día es domingo', () => {
    const lunes = new Date(2026, 11, 7);
    expect(inicioDeSemana(new Date(2026, 11, 7, 0, 0))).toEqual(lunes);
    expect(inicioDeSemana(new Date(2026, 11, 13, 23, 59))).toEqual(lunes);
  });

  it('cruza de año sin saltarse días', () => {
    const dias = diasDeSemana(inicioDeSemana(new Date(2027, 0, 1)));
    expect(dias.map((d) => d.getDate())).toEqual([28, 29, 30, 31, 1, 2, 3]);
    expect(mismoDia(dias[4], new Date(2027, 0, 1, 18))).toBe(true);
  });
});

describe('estado de cada evaluación', () => {
  it.each([
    [{ en_curso: true, puede_iniciar: false }, false, 'en_curso'],
    [{ puede_iniciar: true }, false, 'pendiente'],
    [{ puede_iniciar: true }, true, 'mejorable'],
    [{ puede_iniciar: false }, true, 'entregada'],
    [{ puede_iniciar: false }, false, 'perdida'],
    [undefined, false, 'pendiente'],
  ])('%o, entregada: %s -> %s', (mi_estado, entregada, esperado) => {
    expect(estadoEvaluacion({ mi_estado }, entregada)).toBe(esperado);
  });

  it('ordena por cierre, con las que no cierran al final', () => {
    const lista = [
      { id: 1, nombre_examen: 'Sin fecha' },
      { id: 2, nombre_examen: 'Tarde', configuracion: { fecha_limite: '2026-12-20T00:00:00' } },
      { id: 3, nombre_documento: 'a.pdf', configuracion: { fecha_limite: '2026-12-10T00:00:00', tiempo_limite: 40 }, mis_ajustes: { tiempo_extra: 50 } },
    ];
    const resultado = evaluacionesDelCalendario(lista, [{ cuestionarioId: 2, mejor: { calificacion: 9 } }]);
    expect(resultado.map((e) => e.id)).toEqual([3, 2, 1]);
    expect(resultado[0]).toMatchObject({ nombre: 'a.pdf', tiempoLimite: 60, mejor: null, estado: 'pendiente' });
    expect(resultado[1]).toMatchObject({ mejor: 9, estado: 'mejorable' });
  });
});

describe('tiempo que falta', () => {
  it.each([
    [0.5, 'en 1 min'], [12, 'en 12 min'], [60, 'en 1 h'], [320, 'en 5 h 20 min'],
    [47 * 60, 'en 47 h'], [48 * 60, 'en 2 días'], [-3 * 24 * 60, 'cerró hace 3 días'],
  ])('%s minutos -> %s', (minutos, esperado) => {
    expect(textoRestante(en(minutos), AHORA)).toBe(esperado);
  });

  it('es urgente solo si cierra en menos de 24 h y no ha cerrado', () => {
    expect(esUrgente(en(23 * 60), AHORA)).toBe(true);
    expect(esUrgente(en(24 * 60), AHORA)).toBe(false);
    expect(esUrgente(en(-1), AHORA)).toBe(false);
  });
});
