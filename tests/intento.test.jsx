// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../src/api/cuestionarios';
import { respuestasConIds, useIntentoExamen } from '../src/hooks/useIntentoExamen';

vi.mock('../src/api/cuestionarios', () => ({ guardarBorrador: vi.fn(), entregarIntento: vi.fn() }));

// El estudiante ve primero la pregunta que en el examen es la segunda
const PREGUNTAS = [
  { indice_original: 1, opciones: ['x', 'y'], ids_opciones: ['id-x', 'id-y'] },
  { indice_original: 0, opciones: ['a', 'b'], ids_opciones: ['id-a', 'id-b'] },
];
const INICIO = { inicio_id: 7, segundos_restantes: 600 };

beforeEach(() => {
  vi.useFakeTimers();
  api.guardarBorrador.mockReset().mockResolvedValue({ segundos_restantes: 598 });
  api.entregarIntento.mockReset();
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

function empezar(inicio = INICIO) {
  const { result } = renderHook(() => useIntentoExamen());
  act(() => result.current.reiniciar(inicio, PREGUNTAS));
  return result;
}
const avanzar = (ms) => act(() => vi.advanceTimersByTimeAsync(ms));

it('envía el id de la opción y el índice original', () => {
  expect(respuestasConIds(PREGUNTAS, { 0: 'y', 1: 'a' })).toEqual({ 1: 'id-y', 0: 'id-a' });
  expect(respuestasConIds([{ opciones: ['a'] }], { 0: 'a' })).toEqual({ 0: 'a' }); // examen antiguo, sin ids
});

describe('borrador', () => {
  it('se guarda una sola vez tras varios cambios seguidos', async () => {
    const intento = empezar();
    act(() => intento.current.seleccionar(0, 'x'));
    await avanzar(1000);
    act(() => intento.current.seleccionar(0, 'y'));
    act(() => intento.current.marcarSeguridad(0, true));
    await avanzar(1000);
    expect(api.guardarBorrador).not.toHaveBeenCalled();
    await avanzar(600);
    expect(api.guardarBorrador).toHaveBeenCalledTimes(1);
    expect(api.guardarBorrador.mock.calls[0].slice(0, 2)).toEqual([7, { respuestas: { 1: 'id-y' }, seguridad: { 1: true } }]);
    expect(intento.current.estadoGuardado).toBe('guardado');
  });

  it('si falla la conexión, reintenta', async () => {
    api.guardarBorrador.mockRejectedValueOnce(Object.assign(new Error('sin red'), { status: 0 }));
    const intento = empezar();
    act(() => intento.current.seleccionar(0, 'x'));
    await avanzar(1600);
    expect(intento.current.estadoGuardado).toBe('error');
    await avanzar(5000); // espera del reintento...
    await avanzar(1600); // ...y la del guardado
    expect(api.guardarBorrador).toHaveBeenCalledTimes(2);
    expect(intento.current.estadoGuardado).toBe('guardado');
  });

  it('si el intento ya se entregó (409), no insiste', async () => {
    api.guardarBorrador.mockRejectedValue(Object.assign(new Error('entregado'), { status: 409 }));
    const intento = empezar();
    act(() => intento.current.seleccionar(0, 'x'));
    for (let i = 0; i < 4; i += 1) await avanzar(5000); // por pasos: React aplica cada reintento
    expect(api.guardarBorrador).toHaveBeenCalledTimes(1);
  });

  it('al cerrar la pestaña guarda lo pendiente sin esperar', () => {
    const intento = empezar();
    act(() => intento.current.seleccionar(0, 'x'));
    act(() => { window.dispatchEvent(new Event('pagehide')); });
    expect(api.guardarBorrador).toHaveBeenCalledWith(7, expect.anything(), { keepalive: true });
  });

  it('al retomar, cada respuesta vuelve a la pregunta que le toca', () => {
    const intento = empezar({ ...INICIO, borrador: { respuestas: { 0: 'b', 1: 'x', 9: 'ya no existe' }, seguridad: { 0: false } } });
    expect(intento.current.respuestas).toEqual({ 1: 'b', 0: 'x' });
    expect(intento.current.seguridad).toEqual({ 1: false });
  });

  it('si el docente da más tiempo, el reloj se alarga; nunca se acorta', async () => {
    const intento = empezar();
    api.guardarBorrador.mockResolvedValue({ segundos_restantes: 900 });
    act(() => intento.current.seleccionar(0, 'x'));
    await avanzar(1600);
    const alargado = intento.current.inicio.segundos_restantes;
    expect(alargado).toBeGreaterThan(895);
    api.guardarBorrador.mockResolvedValue({ segundos_restantes: 10 });
    act(() => intento.current.seleccionar(0, 'y'));
    await avanzar(1600);
    expect(intento.current.inicio.segundos_restantes).toBe(alargado);
  });
});

describe('entrega', () => {
  it('si falla, conserva las respuestas para volver a intentar', async () => {
    api.entregarIntento.mockRejectedValueOnce(new Error('sin red'));
    const intento = empezar();
    act(() => intento.current.seleccionar(0, 'x'));
    await act(() => expect(intento.current.entregar({ id: 3, preguntas_json: PREGUNTAS })).rejects.toThrow('sin red'));
    expect(intento.current).toMatchObject({ terminado: false, enviando: false, respuestas: { 0: 'x' } });
  });

  it('después de entregar ya no se puede cambiar nada', async () => {
    api.entregarIntento.mockResolvedValue({ intento: { id: 1 } });
    const intento = empezar();
    act(() => intento.current.seleccionar(0, 'x'));
    await avanzar(30000);
    await act(() => intento.current.entregar({ id: 3, preguntas_json: PREGUNTAS }));
    expect(api.entregarIntento).toHaveBeenCalledWith(3, { respuestas: { 1: 'id-x' }, tiempoSegundos: 30, seguridad: {}, inicioId: 7 });
    act(() => intento.current.seleccionar(0, 'y'));
    expect(intento.current).toMatchObject({ terminado: true, respuestas: { 0: 'x' } });
  });
});
