import React from 'react';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Restablecer from './pages/Restablecer';
import AppLayout from './layouts/AppLayout';
import SesionProvider from './context/SesionProvider';
import VistaPerfil from './components/dashboard/VistaPerfil';
import {
  InicioSegunRol, SoloRol,
  RutaInicioDocente, RutaComunidad, RutaCrearExamen, RutaHistorial, RutaBanco, RutaClases,
  RutaMisEvaluaciones, RutaConfiguracion, RutaExamen, RutaResultados,
  RutaMisResultados, RutaRevisionPropia, RutaRevisionDocente, RutaPractica, RutaFormatos, RutaCalificarHojas, RutaRepaso, RutaGuia,
  RutaTemasDebiles, RutaProgreso, RutaCalendario, RutaNotas, RutaUnirse,
} from './pages/app/rutas';

// createBrowserRouter (en lugar de <BrowserRouter>) habilita useBlocker,
// que protege al estudiante de salir del examen con el botón Atrás.
const router = createBrowserRouter([
  // Ruta pública: Landing Page
  { path: '/', element: <Home /> },
  // 4.7: enlace del correo para elegir una contraseña nueva
  { path: '/restablecer', element: <Restablecer /> },

  // Enlace anterior a la aplicación
  { path: '/evaluaciones-ia', element: <Navigate to="/app" replace /> },

  // Aplicación (requiere sesión; AppLayout redirige al inicio si no la hay)
  {
    path: '/app',
    element: <AppLayout />,
    children: [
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
    ],
  },

  // Cualquier otra URL: landing
  { path: '*', element: <Navigate to="/" replace /> },
]);

function App() {
  return (
    <SesionProvider>
      <RouterProvider router={router} />
    </SesionProvider>
  );
}

export default App;
