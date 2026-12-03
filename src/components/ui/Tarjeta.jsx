import React from 'react';
import { CLASES_TARJETA } from './estilos';

const RELLENOS = {
  ninguno: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
};

/**
 * Contenedor blanco con borde y esquinas redondeadas que usan todas las pantallas.
 * - `relleno`: ninguno | sm | md | lg.
 * - `como`: etiqueta a usar (div, section, form, li...).
 */
function Tarjeta({ relleno = 'md', como = 'div', className = '', children, ...props }) {
  const Elemento = como;
  return (
    <Elemento className={`${CLASES_TARJETA} ${RELLENOS[relleno]} ${className}`} {...props}>
      {children}
    </Elemento>
  );
}

export default Tarjeta;
