// Tema claro/oscuro: se guarda en localStorage y se aplica con la clase 'dark' del <html>.
const CLAVE = 'temaQuizAI';

export function temaOscuroGuardado() {
  try {
    return localStorage.getItem(CLAVE) === 'dark';
  } catch {
    return false; // almacenamiento bloqueado (p. ej. navegación privada estricta)
  }
}

export function aplicarTema(oscuro) {
  document.documentElement.classList.toggle('dark', oscuro);
}

export function guardarTema(oscuro) {
  try {
    localStorage.setItem(CLAVE, oscuro ? 'dark' : 'light');
  } catch {
    // sin almacenamiento: el tema dura solo esta visita
  }
  aplicarTema(oscuro);
}
