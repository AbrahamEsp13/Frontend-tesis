import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aValorFechaLocal, deValorFechaLocal, fechaUtc, formatearReloj, resumenConfiguracion, textoMotivo, textoRespuestasOcultas,
  tieneConfiguracion,
} from '../src/utils/configuracion';
import { minutosConExtra, textoParaLeer } from '../src/utils/ajustes';
import { enOrdenDelIntento, fuePresentada, textoOpcion } from '../src/utils/orden';
import { pareceEscaneado, problemaRango, textoRango } from '../src/utils/rangoPaginas';

describe('fechas', () => {
  it('el backend manda UTC sin zona y se muestra en hora local', () => {
    expect(fechaUtc('2026-12-10T05:30:00').toISOString()).toBe('2026-12-10T05:30:00.000Z');
    expect(fechaUtc('2026-12-10T05:30:00-06:00').toISOString()).toBe('2026-12-10T11:30:00.000Z');
    expect(aValorFechaLocal('2026-12-10T05:30:00')).toBe('2026-12-09T23:30'); // México: UTC-6
    expect(aValorFechaLocal(null)).toBe('');
  });

  it('lo que elige el docente llega igual después de guardarse', () => {
    expect(aValorFechaLocal(deValorFechaLocal('2026-12-09T23:30'))).toBe('2026-12-09T23:30');
    expect(deValorFechaLocal('')).toBeNull();
  });
});

it('reloj del examen', () => {
  expect([725, 3725, 0, -5, 59.9].map(formatearReloj)).toEqual(['12:05', '1:02:05', '00:00', '00:00', '00:59']);
});

describe('tiempo extra', () => {
  it('se suma al tiempo límite', () => {
    expect(minutosConExtra(40, { tiempo_extra: 50 })).toBe(60);
    expect(minutosConExtra(40, null)).toBe(40);
    expect(minutosConExtra(null, { tiempo_extra: 50 })).toBeNull();
  });
});

describe('resumen de la configuración', () => {
  beforeEach(() => { vi.useFakeTimers({ now: new Date('2026-12-09T12:00:00Z') }); });
  afterEach(() => { vi.useRealTimers(); });
  const textos = (...datos) => resumenConfiguracion(...datos).map((c) => c.texto);

  it('dice si ya cerró', () => {
    expect(textos({ fecha_limite: '2026-12-09T11:00:00' })[0]).toMatch(/^Cerró el/);
    expect(textos({ fecha_limite: '2026-12-09T13:00:00' })[0]).toMatch(/^Cierra el/);
  });

  it('al estudiante le muestra su tiempo extra y sus intentos, sin pasarse del máximo', () => {
    const config = { tiempo_limite: 20, intentos_maximos: 2 };
    expect(textos(config, { intentos_usados: 3 }, { tiempo_extra: 100 })).toEqual(['40 min para responder (con tu +100 %)', 'Intentos: 2 de 2']);
    expect(textos({ intentos_maximos: 1 })).toEqual(['1 intento']);
  });

  it('sin límites no muestra nada', () => {
    expect(textos(null)).toEqual([]);
    expect(tieneConfiguracion({ mostrar_respuestas: 'al_entregar' })).toBeFalsy();
    expect(tieneConfiguracion({ mostrar_respuestas: 'nunca' })).toBeTruthy();
  });

  it('explica por qué no puede iniciar o ver respuestas', () => {
    expect(textoMotivo('sin_intentos')).toBe('Ya usaste todos tus intentos.');
    expect(textoMotivo('otro')).toBeNull();
    expect(textoRespuestasOcultas({ mostrar_respuestas: 'despues_del_cierre', fecha_limite: '2026-12-20T00:00:00' })).toMatch(/después del cierre/);
    expect(textoRespuestasOcultas({ mostrar_respuestas: 'nunca' })).toMatch(/decidió no mostrar/);
  });
});

describe('preguntas y opciones barajadas', () => {
  const PREGUNTAS = [
    { pregunta: 'p0', opciones: ['a) Uno', 'b) Dos'] },
    { pregunta: 'p1', opciones: ['a) Tres', 'b) Cuatro'] },
  ];

  it('la revisión sigue el orden que vio el estudiante', () => {
    const [primera, segunda] = enOrdenDelIntento(PREGUNTAS, { preguntas: [1, 0], opciones: { 1: [1, 0] } });
    expect(primera).toMatchObject({ indice: 1, barajadas: true, opciones: [{ texto: 'b) Cuatro', posicion: 1 }, { texto: 'a) Tres', posicion: 0 }] });
    expect(segunda).toMatchObject({ indice: 0, barajadas: false });
    expect(enOrdenDelIntento(PREGUNTAS, null).map((p) => p.indice)).toEqual([0, 1]);
  });

  it('quita la letra solo si las opciones se barajaron', () => {
    expect(textoOpcion({ opciones_barajadas: true }, 'c) París')).toBe('París');
    expect(textoOpcion({}, 'c) París')).toBe('c) París');
    expect(textoParaLeer({ pregunta: '¿Capital?', opciones: ['a) París'], opciones_barajadas: true }, 0, 5))
      .toBe('Pregunta 1 de 5. ¿Capital? Opción 1: París.');
  });

  it('en un examen impreso parcial, solo cuentan las preguntas incluidas', () => {
    expect(fuePresentada({ orden: { parcial: true, preguntas: [1] } }, 0)).toBe(false);
    expect(fuePresentada({ orden: { preguntas: [1] } }, 0)).toBe(true);
  });
});

describe('páginas del PDF', () => {
  it('valida el rango', () => {
    expect(problemaRango('', '')).toBeNull();
    expect(problemaRango('3', '7', 10)).toBeNull();
    expect(problemaRango('7', '3')).toMatch(/igual o mayor/);
    expect(problemaRango('0', '')).toMatch(/a partir de 1/);
    expect(problemaRango('11', '', 10)).toBe('El PDF tiene 10 páginas.');
  });

  it('describe el rango usado y avisa si parece escaneado', () => {
    expect(textoRango({ pagina_inicio: 4, pagina_fin: 7, paginas_totales: 10 })).toBe('las páginas 4 a 7 (de 10)');
    expect(textoRango({ pagina_inicio: 1, pagina_fin: 10, paginas_totales: 10 })).toBe('');
    expect(pareceEscaneado({ paginas_sin_texto: 4, paginas_totales: 12 })).toBe(true);
    expect(pareceEscaneado({ paginas_sin_texto: 3, paginas_totales: 12 })).toBe(false);
  });
});
