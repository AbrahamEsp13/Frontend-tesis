import React, { useId } from 'react';
import { clasesCampo } from './estilos';

/**
 * Etiqueta de un campo. `htmlFor` apunta al id del control.
 * Con `como="legend"` sirve de título a un <fieldset> (grupos de radios o casillas).
 */
export function Etiqueta({ como = 'label', className = '', children, ...props }) {
  const Elemento = como;
  return (
    <Elemento className={`block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1 ${className}`} {...props}>
      {children}
    </Elemento>
  );
}

/**
 * Campo de formulario: input, textarea o select con su etiqueta, ayuda y error.
 *
 * - `como`: input (por omisión) | textarea | select. Las opciones del select van como `children`.
 * - `etiqueta`: texto visible asociado al control. Sin etiqueta, da un `aria-label`.
 * - `ayuda`: texto chico debajo del campo.
 * - `error`: mensaje de error; marca el campo en rojo y lo anuncia a los lectores de pantalla.
 * - `tamano`: sm | md.
 * - `className` va al control; `classNameContenedor` al envoltorio (solo si hay etiqueta, ayuda o error).
 */
function Campo({
  como: Control = 'input',
  etiqueta,
  ayuda,
  error,
  tamano = 'md',
  id,
  className = '',
  classNameContenedor = '',
  children,
  ...props
}) {
  const idAuto = useId();
  const idControl = id ?? idAuto;
  const idAyuda = `${idControl}-ayuda`;
  const idError = `${idControl}-error`;
  const describe = [ayuda && idAyuda, error && idError].filter(Boolean).join(' ') || undefined;

  const control = (
    <Control
      id={idControl}
      aria-invalid={error ? true : undefined}
      aria-describedby={describe}
      className={`${clasesCampo({ tamano, error: !!error })} ${Control === 'select' ? 'cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </Control>
  );

  if (!etiqueta && !ayuda && !error) return control;

  return (
    <div className={classNameContenedor}>
      {etiqueta && <Etiqueta htmlFor={idControl}>{etiqueta}</Etiqueta>}
      {control}
      {ayuda && !error && <p id={idAyuda} className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ayuda}</p>}
      {error && <p id={idError} role="alert" className="mt-1 text-xs font-bold text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

export default Campo;
