// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useOutletContext } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AppLayout from '../src/layouts/AppLayout';
import { SesionContext } from '../src/context/sesion';
import { iniciarIntento, listarCuestionarios } from '../src/api/cuestionarios';
import { listarNotificaciones } from '../src/api/notificaciones';
import { cargarVistaExamen } from '../src/pages/app/pantallas';

// Ninguna petición sale de aquí: todo lo que llama el layout al entrar está simulado
vi.mock('../src/api/cuestionarios', async (original) => ({ ...(await original()), iniciarIntento: vi.fn(), listarCuestionarios: vi.fn() }));
vi.mock('../src/api/notificaciones', async (original) => ({ ...(await original()), listarNotificaciones: vi.fn() }));
vi.mock('../src/pages/app/pantallas', () => ({ cargarVistaExamen: vi.fn() }));

const EXAMEN = { id: 5, nombre_examen: 'Parcial', preguntas_json: [{ pregunta: 'p1', opciones: ['a', 'b'] }], configuracion: { intentos_maximos: 1 } };

function Evaluaciones() {
  const { setModalConfirmarInicio } = useOutletContext();
  return <button onClick={() => setModalConfirmarInicio({ abierto: true, registro: EXAMEN })}>Abrir examen</button>;
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('las pruebas no usan la red'))));
  window.scrollTo = vi.fn();
  iniciarIntento.mockReset().mockResolvedValue({ inicio_id: 1, segundos_restantes: 60 });
  listarCuestionarios.mockReset().mockResolvedValue([]);
  listarNotificaciones.mockReset().mockResolvedValue({ data: [], no_leidas: 0 });
  cargarVistaExamen.mockReset().mockResolvedValue({});
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function comenzar() {
  const router = createMemoryRouter([{
    path: '/app', element: <AppLayout />, children: [
      { path: 'evaluaciones', element: <Evaluaciones /> },
      { path: 'examen/:id', element: <p>Pantalla del examen</p> },
    ],
  }], { initialEntries: ['/app/evaluaciones'] });
  const sesion = { usuario: { id: 1, nombre: 'Ana', rol: 'estudiante' }, rol: 'estudiante', creditos: 0, cerrarSesion: vi.fn() };
  render(<SesionContext.Provider value={sesion}><RouterProvider router={router} /></SesionContext.Provider>);
  fireEvent.click(screen.getByText('Abrir examen'));
  fireEvent.click(screen.getByText('Sí, Comenzar'));
  return router;
}

it('si la pantalla del examen no se descarga, no se gasta un intento', async () => {
  cargarVistaExamen.mockRejectedValue(new TypeError('Failed to fetch dynamically imported module'));
  const router = comenzar();
  expect(await screen.findByText(/no se usó ningún intento/)).toBeTruthy();
  expect(iniciarIntento).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe('/app/evaluaciones');
});

it('el inicio se registra solo cuando la pantalla ya está lista', async () => {
  let terminar;
  cargarVistaExamen.mockReturnValue(new Promise((listo) => { terminar = listo; }));
  const router = comenzar();
  await waitFor(() => expect(screen.getByText('Iniciando...')).toBeTruthy());
  expect(iniciarIntento).not.toHaveBeenCalled();
  terminar({});
  expect(await screen.findByText('Pantalla del examen')).toBeTruthy();
  expect(iniciarIntento).toHaveBeenCalledExactlyOnceWith(5);
  expect(router.state.location.pathname).toBe('/app/examen/5');
});
