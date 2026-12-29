import { lazy } from 'react';

// Cada pantalla se descarga al abrirla, no al entrar a la app. Mientras llega se ve un esqueleto
// (Suspense en AppLayout) y, si no se puede descargar, PantallaError.

/**
 * La del examen también se pide por adelantado: AppLayout espera a tenerla ANTES de registrar el inicio,
 * porque desde ahí corre el tiempo y se consume un intento.
 */
export const cargarVistaExamen = () => import('../../components/dashboard/VistaExamen');
export const VistaExamen = lazy(cargarVistaExamen);

export const VistaComunidad = lazy(() => import('../../components/dashboard/VistaComunidad'));
export const VistaBanco = lazy(() => import('../../components/dashboard/VistaBanco'));
export const VistaInicioDocente = lazy(() => import('../../components/dashboard/VistaInicioDocente'));
export const VistaCrearExamen = lazy(() => import('../../components/dashboard/VistaCrearExamen'));
export const VistaHistorialDocente = lazy(() => import('../../components/dashboard/VistaHistorialDocente'));
export const VistaPanelEstudiante = lazy(() => import('../../components/dashboard/VistaPanelEstudiante'));
export const VistaConfiguracion = lazy(() => import('../../components/dashboard/VistaConfiguracion'));
export const VistaResultados = lazy(() => import('../../components/dashboard/VistaResultados'));
export const VistaClases = lazy(() => import('../../components/dashboard/VistaClases'));
export const VistaMisResultados = lazy(() => import('../../components/dashboard/VistaMisResultados'));
export const VistaRevisionIntento = lazy(() => import('../../components/dashboard/VistaRevisionIntento'));
export const VistaPractica = lazy(() => import('../../components/dashboard/VistaPractica'));
export const VistaRepaso = lazy(() => import('../../components/dashboard/VistaRepaso'));
export const VistaGuia = lazy(() => import('../../components/dashboard/VistaGuia'));
export const VistaTemasDebiles = lazy(() => import('../../components/dashboard/VistaTemasDebiles'));
export const VistaProgreso = lazy(() => import('../../components/dashboard/VistaProgreso'));
export const VistaCalendario = lazy(() => import('../../components/dashboard/VistaCalendario'));
export const VistaNotas = lazy(() => import('../../components/dashboard/VistaNotas'));
export const VistaUnirse = lazy(() => import('../../components/dashboard/VistaUnirse'));
export const VistaFormatos = lazy(() => import('../../components/dashboard/VistaFormatos'));
export const VistaCalificarHojas = lazy(() => import('../../components/dashboard/VistaCalificarHojas'));
export const VistaPerfil = lazy(() => import('../../components/dashboard/VistaPerfil'));
