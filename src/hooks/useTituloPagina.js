import { useEffect } from 'react';

const MARCA = 'QuizAI';

/**
 * Pone el título de la pestaña: "Sección · QuizAI", o solo "QuizAI" sin sección.
 * Con `completo`, usa el texto tal cual (la página de inicio pública).
 */
export function useTituloPagina(seccion, { completo = false } = {}) {
  useEffect(() => {
    document.title = completo ? seccion : seccion ? `${seccion} · ${MARCA}` : MARCA;
  }, [seccion, completo]);
}
