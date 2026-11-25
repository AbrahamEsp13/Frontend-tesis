/** Páginas de la cita al documento: "pág. 4" o "págs. 4-5". */
export const textoPaginas = ({ pagina, pagina_fin: paginaFin }) =>
  !paginaFin || paginaFin === pagina ? `pág. ${pagina}` : `págs. ${pagina}-${paginaFin}`;
