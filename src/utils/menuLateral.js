// Preferencia del menú lateral contraído (solo íconos; pantallas medianas o más), guardada en el navegador.
const CLAVE = 'quizai_menu_contraido';

export const menuContraidoGuardado = () => {
  try { return localStorage.getItem(CLAVE) === '1'; } catch { return false; }
};

export const guardarMenuContraido = (contraido) => {
  try { localStorage.setItem(CLAVE, contraido ? '1' : '0'); } catch { /* sin almacenamiento */ }
};
