import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import SesionProvider from './context/SesionProvider';
import PantallaError from './components/ui/PantallaError';
import { VistaPerfil } from './pages/app/pantallas';
import {
  InicioSegunRol, SoloRol,
  RutaInicioDocente, RutaComunidad, RutaCrearExamen, RutaHistorial, RutaBanco, RutaClases,
  RutaMisEvaluaciones, RutaConfiguracion, RutaExamen, RutaResultados,
  RutaMisResultados, RutaRevisionPropia, RutaRevisionDocente, RutaPractica, RutaFormatos, RutaCalificarHojas, RutaRepaso, RutaGuia,
  RutaTemasDebiles, RutaProgreso, RutaCalendario, RutaNotas, RutaUnirse,
} from './pages/app/rutas';

const Home = lazy(() => import('./pages/Home'));
const Restablecer = lazy(() => import('./pages/Restablecer'));
const AppLayout = lazy(() => import('./layouts/AppLayout'));

// createBrowserRouter (en lugar de <BrowserRouter>) habilita useBlocker,
// que protege al estudiante de salir del examen con el botón Atrás.
const router = createBrowserRouter([
  // Ruta pública: Landing Page
  { path: '/', element: <Home />, errorElement: <PantallaError completa /> },
  // 4.7: enlace del correo para elegir una contraseña nueva
  { path: '/restablecer', element: <Restablecer />, errorElement: <PantallaError completa /> },

  // Enlace anterior a la aplicación
  { path: '/evaluaciones-ia', element: <Navigate to="/app" replace /> },

  // Aplicación (requiere sesión; AppLayout redirige al inicio si no la hay)
  {
    path: '/app',
    element: <AppLayout />,
    errorElement: <PantallaError completa />,
    // Sin ruta propia: si una pantalla falla, el aviso sale en su lugar y el menú sigue funcionando
    children: [{ errorElement: <PantallaError />, children: [
      { index: true, element: <InicioSegunRol /> },

      // Docente
      { path: 'inicio', element: <SoloRol rol="docente"><RutaInicioDocente /></SoloRol> },
      { path: 'comunidad', element: <SoloRol rol="docente"><RutaComunidad /></SoloRol> },
      { path: 'nuevo', element: <SoloRol rol="docente"><RutaCrearExamen /></SoloRol> },
      { path: 'historial', element: <SoloRol rol="docente"><RutaHistorial /></SoloRol> },
      { path: 'banco', element: <SoloRol rol="docente"><RutaBanco /></SoloRol> },
      { path: 'resultados/:id', element: <SoloRol rol="docente"><RutaResultados /></SoloRol> },
      { path: 'resultados/:id/intento/:intentoId', element: <SoloRol rol="docente"><RutaRevisionDocente /></SoloRol> },
      { path: 'resultados/:id/hojas', element: <SoloRol rol="docente"><RutaCalificarHojas /></SoloRol> },
      { path: 'clases', element: <SoloRol rol="docente"><RutaClases /></SoloRol> },
      { path: 'formatos', element: <SoloRol rol="docente"><RutaFormatos /></SoloRol> },

      // Estudiante
      { path: 'evaluaciones', element: <SoloRol rol="estudiante"><RutaMisEvaluaciones /></SoloRol> },
      { path: 'mis-resultados', element: <SoloRol rol="estudiante"><RutaMisResultados /></SoloRol> },
      { path: 'mis-resultados/:intentoId', element: <SoloRol rol="estudiante"><RutaRevisionPropia /></SoloRol> },
      { path: 'practica/:practicaId', element: <SoloRol rol="estudiante"><RutaPractica /></SoloRol> },
      { path: 'repaso', element: <SoloRol rol="estudiante"><RutaRepaso /></SoloRol> },
      { path: 'notas', element: <SoloRol rol="estudiante"><RutaNotas /></SoloRol> },
      { path: 'calendario', element: <SoloRol rol="estudiante"><RutaCalendario /></SoloRol> },
      { path: 'progreso', element: <SoloRol rol="estudiante"><RutaProgreso /></SoloRol> },
      { path: 'temas/:id', element: <SoloRol rol="estudiante"><RutaTemasDebiles /></SoloRol> },

      // Ambos roles
      { path: 'perfil', element: <VistaPerfil /> },
      { path: 'configuracion', element: <RutaConfiguracion /> },
      { path: 'examen/:id', element: <RutaExamen /> },
      { path: 'guia/:id', element: <RutaGuia /> },
      { path: 'unirse/:codigo', element: <RutaUnirse /> }, // 6.9 enlace del QR de la clase

      // Cualquier otra subruta: pantalla inicial del rol
      { path: '*', element: <InicioSegunRol /> },
    ] }],
  },

  // Cualquier otra URL: landing
  { path: '*', element: <Navigate to="/" replace /> },
]);

function App() {
  return (
    <SesionProvider>
      <Suspense fallback={<div className="min-h-screen bg-[#f8f9fa] dark:bg-gray-900" role="status"><span className="sr-only">Cargando QuizAI...</span></div>}>
        <RouterProvider router={router} />
      </Suspense>
    </SesionProvider>
  );
}

export default App;
