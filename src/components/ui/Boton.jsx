import React from 'react';

// Las clases van completas (no armadas con plantillas) para que Tailwind las detecte.
const BASE =
  'inline-flex items-center justify-center font-bold border cursor-pointer outline-none transition-colors ' +
  'focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-gray-900 ' +
  'disabled:opacity-50 disabled:cursor-not-allowed aria-busy:cursor-wait whitespace-nowrap';

const VARIANTES = {
  // Acción principal de la pantalla
  primario: 'bg-marca-600 hover:bg-marca-700 disabled:hover:bg-marca-600 border-transparent text-white focus-visible:ring-marca-400',
  // Acciones de apoyo (cancelar, copiar, descargar)
  secundario: 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:hover:bg-white dark:disabled:hover:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 focus-visible:ring-marca-400',
  // Borrar o algo que no se puede deshacer
  peligro: 'bg-red-600 hover:bg-red-700 disabled:hover:bg-red-600 border-transparent text-white focus-visible:ring-red-400',
  // Entregar, confirmar un resultado positivo
  exito: 'bg-green-600 hover:bg-green-700 disabled:hover:bg-green-600 border-transparent text-white focus-visible:ring-green-400',
  // Acciones que usan la IA (generar, practicar, regenerar)
  ia: 'bg-purple-600 hover:bg-purple-700 disabled:hover:bg-purple-600 border-transparent text-white focus-visible:ring-purple-400',
  // Acción de la IA menos prominente que `ia`: solo borde y texto morados
  contornoIa: 'bg-transparent hover:bg-purple-50 dark:hover:bg-purple-900/20 disabled:hover:bg-transparent border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 focus-visible:ring-purple-400',
  // Avisos del estudiante al docente (reportar una pregunta)
  advertencia: 'bg-amber-500 hover:bg-amber-600 disabled:hover:bg-amber-500 border-transparent text-white focus-visible:ring-amber-400',
  // Enlace con forma de botón, sin fondo
  texto: 'bg-transparent hover:bg-marca-50 dark:hover:bg-marca-900/20 disabled:hover:bg-transparent border-transparent text-marca-600 dark:text-marca-400 focus-visible:ring-marca-400',
  // Como `texto`, pero la acción borra o retira algo
  textoPeligro: 'bg-transparent hover:bg-red-50 dark:hover:bg-red-900/20 disabled:hover:bg-transparent border-transparent text-red-600 dark:text-red-400 focus-visible:ring-red-400',
  // Acciones discretas en listas (editar, quitar); gris que se aclara al pasar
  sutil: 'bg-transparent hover:bg-gray-100 dark:hover:bg-gray-700 disabled:hover:bg-transparent border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white focus-visible:ring-marca-400',
  // Como `sutil`, pero la acción borra algo
  sutilPeligro: 'bg-transparent hover:bg-red-50 dark:hover:bg-red-900/20 disabled:hover:bg-transparent border-transparent text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 focus-visible:ring-red-400',
};

// Sombra de los botones de color: discreta por omisión; `destacado` la agranda con el color del botón.
// Las variantes sin fondo no llevan sombra.
const SOMBRAS = {
  primario: 'shadow-sm', peligro: 'shadow-sm', exito: 'shadow-sm', ia: 'shadow-sm', advertencia: 'shadow-sm',
};
const SOMBRAS_DESTACADO = {
  primario: 'shadow-lg shadow-marca-500/30',
  peligro: 'shadow-lg shadow-red-500/30',
  exito: 'shadow-lg shadow-green-500/30',
  ia: 'shadow-lg shadow-purple-500/30',
  advertencia: 'shadow-lg shadow-amber-500/30',
};

const TAMANOS = {
  sm: 'text-xs gap-1 py-1.5 px-3 rounded-lg',
  md: 'text-sm gap-2 py-2.5 px-5 rounded-xl',
  lg: 'text-base gap-2 py-3.5 px-7 rounded-2xl',
  // Una sola acción que domina la pantalla (Generar, Iniciar, Entregar)
  xl: 'text-lg gap-2 py-4 px-8 rounded-2xl',
};

// Botones de solo ícono: cuadrados, con área táctil de al menos 36 px (44 px en lg)
const TAMANOS_ICONO = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-9 h-9 rounded-xl',
  lg: 'w-11 h-11 rounded-full',
  xl: 'w-12 h-12 rounded-full',
};

const TAMANO_SIMBOLO = { sm: 'text-[16px]', md: 'text-[20px]', lg: 'text-[22px]', xl: 'text-[24px]' };

/**
 * Botón de la app. Unifica tamaños, bordes, foco, deshabilitado y modo oscuro.
 *
 * - `variante`: primario | secundario | peligro | exito | ia | contornoIa | advertencia | texto |
 *   textoPeligro | sutil | sutilPeligro.
 * - `tamano`: sm | md | lg | xl.
 * - `destacado`: sombra grande del color del botón, para la acción principal de una pantalla.
 * - `icono`: nombre de Material Symbols que va antes del texto.
 * - `iconoFinal`: ícono después del texto (p. ej. una flecha).
 * - `cargando`: deshabilita el botón y cambia el ícono por uno girando; `textoCargando` reemplaza el texto.
 * - `anchoCompleto`: ocupa todo el ancho disponible.
 * - Sin `children` es un botón de solo ícono y necesita `aria-label` (o `title`).
 * - Para ocultarlo según el ancho usa `max-sm:hidden` y similares: `hidden` choca con su `inline-flex`.
 * - `como`: otro elemento o componente en lugar de <button> (p. ej. `Link` de react-router o 'a').
 */
function Boton({
  variante = 'primario',
  tamano = 'md',
  icono,
  iconoFinal,
  cargando = false,
  textoCargando,
  anchoCompleto = false,
  destacado = false,
  como: Elemento = 'button',
  type,
  disabled,
  className = '',
  children,
  ...props
}) {
  const soloIcono = children == null || children === false;
  const simbolo = cargando ? 'progress_activity' : icono;
  const contenido = cargando && textoCargando ? textoCargando : children;

  const clases = [
    BASE,
    VARIANTES[variante],
    (destacado ? SOMBRAS_DESTACADO[variante] : SOMBRAS[variante]) ?? '',
    soloIcono ? TAMANOS_ICONO[tamano] : TAMANOS[tamano],
    anchoCompleto ? 'w-full' : '',
    className,
  ].join(' ');

  const esBoton = Elemento === 'button';

  return (
    <Elemento
      {...(esBoton ? { type: type ?? 'button', disabled: disabled || cargando } : {})}
      aria-busy={cargando || undefined}
      className={clases}
      {...props}
    >
      {simbolo && (
        <span className={`material-symbols-outlined ${TAMANO_SIMBOLO[tamano]} ${cargando ? 'animate-spin' : ''}`} aria-hidden="true">
          {simbolo}
        </span>
      )}
      {contenido}
      {iconoFinal && !cargando && (
        <span className={`material-symbols-outlined ${TAMANO_SIMBOLO[tamano]}`} aria-hidden="true">{iconoFinal}</span>
      )}
    </Elemento>
  );
}

export default Boton;
