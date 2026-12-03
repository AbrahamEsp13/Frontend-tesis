// Clases compartidas de los componentes de components/ui, para los casos en que no conviene
// usar el componente (p. ej. un <Link> con forma de tarjeta o un input de archivo).
// Las clases van completas (no armadas con plantillas) para que Tailwind las detecte.

export const CLASES_TARJETA =
  'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors';

const BASE_CAMPO =
  'w-full bg-gray-50 dark:bg-gray-900/50 border rounded-xl outline-none transition-colors ' +
  'text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 ' +
  'focus:bg-white dark:focus:bg-gray-900 focus:ring-2 ' +
  'disabled:opacity-60 disabled:cursor-not-allowed';

const CAMPO_NORMAL = 'border-gray-200 dark:border-gray-700 focus:border-marca-500 focus:ring-marca-500/20';
const CAMPO_CON_ERROR = 'border-red-400 dark:border-red-500 focus:border-red-500 focus:ring-red-500/20';

const TAMANOS_CAMPO = {
  sm: 'p-2.5 text-sm',
  md: 'p-3',
};

/** Clases de un campo de formulario (input, textarea o select). */
export function clasesCampo({ tamano = 'md', error = false } = {}) {
  return `${BASE_CAMPO} ${error ? CAMPO_CON_ERROR : CAMPO_NORMAL} ${TAMANOS_CAMPO[tamano]}`;
}
