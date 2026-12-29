# QuizAI: frontend

Aplicación web (React 19 + Vite + Tailwind CSS 4) de QuizAI: los docentes generan
evaluaciones a partir de un PDF con IA, las organizan en clases y revisan los
resultados; los estudiantes se unen a clases con un código y responden las evaluaciones.

El backend está en el repositorio `Backend-tesis`.

## Puesta en marcha

Requiere Node.js 22.22.2 (o 24.15) o superior y el backend corriendo (por defecto en `http://localhost:8000`).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | Uso |
|---|---|
| `npm run dev` | Servidor de desarrollo. |
| `npm run build` | Compilación de producción en `dist/`. |
| `npm run preview` | Sirve la compilación localmente. |
| `npm run lint` | ESLint. |
| `npm test` | Pruebas (Vitest) de `tests/`; no usan el backend ni la red. `npm run test:watch` las repite al guardar. |

## Configuración

- `VITE_API_URL`: URL del backend. En desarrollo se toma de `.env.development`
  (`http://localhost:8000`). En producción, si no se define, se usa el backend de Render
  configurado en `src/config.js`.
- El backend debe permitir el origen del frontend en su variable `CORS_ORIGINS`.
- `vercel.json` redirige todas las rutas a `index.html` para que funcionen las URLs de React Router.

## Estructura de `src/`

| Carpeta | Contenido |
|---|---|
| `api/` | Llamadas al backend. `cliente.js` agrega el token JWT y convierte los errores en `ApiError`. |
| `context/` | `SesionProvider`: usuario en sesión, token y créditos. |
| `hooks/` | Lógica de cada pantalla (historial, editor de examen, intento, generador, resultados, clases). |
| `layouts/AppLayout.jsx` | Estructura de la sección privada (`/app`): barra superior, menú lateral y diálogos. |
| `pages/` | Página pública (`Home`) y las rutas de `/app` (`pages/app/rutas.jsx`). Cada pantalla se descarga al abrirla: se declaran en `pages/app/pantallas.js`. |
| `components/dashboard/` | Vistas de la aplicación (crear examen, historial, resultados, clases, examen, perfil, configuración). |
| `components/ui/` | Componentes reutilizables (`Modal`, `Dialogo`). |
| `utils/` | Utilidades puras: estadísticas de resultados, exportaciones, niveles de complejidad. |

## Rutas

| Ruta | Rol | Pantalla |
|---|---|---|
| `/` | Público | Página de inicio, registro e inicio de sesión. |
| `/app/comunidad` | Docente | Exámenes compartidos por otros docentes. |
| `/app/nuevo` | Docente | Generar un examen desde un PDF. |
| `/app/historial` | Docente | Exámenes propios: editar, publicar, compartir, exportar. |
| `/app/resultados/:id` | Docente | Calificaciones y estadísticas de un examen. |
| `/app/clases` | Docente | Clases, códigos de acceso y exámenes asignados. |
| `/app/resultados/:id/intento/:intentoId` | Docente | Revisión del intento de un estudiante. |
| `/app/evaluaciones` | Estudiante | Unirse a clases y ver las evaluaciones disponibles. |
| `/app/mis-resultados` | Estudiante | Calificaciones propias por evaluación. |
| `/app/mis-resultados/:intentoId` | Estudiante | Revisión de un intento: respuestas, clave y retroalimentación. |
| `/app/examen/:id` | Ambos | Vista previa/edición (docente) o intento (estudiante). |
| `/app/perfil`, `/app/configuracion` | Ambos | Perfil, tema, preferencias IA, contraseña y cuenta. |
