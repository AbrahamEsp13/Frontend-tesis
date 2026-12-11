import { useCallback, useEffect, useRef, useState } from 'react';

/** Una voz en español del navegador (prefiere la de México), o null para usar la predeterminada. */
function vozEnEspanol() {
  const voces = window.speechSynthesis.getVoices();
  return voces.find((v) => v.lang?.toLowerCase() === 'es-mx')
    ?? voces.find((v) => v.lang?.toLowerCase().startsWith('es'))
    ?? null;
}

/**
 * 6.10 Lectura en voz alta con la voz del navegador (speechSynthesis): sin servidor ni IA.
 * `leer(clave, texto)` lee (o detiene si ya está leyendo esa clave); `leyendo` es la clave en curso.
 * Al desmontar se detiene.
 */
export function useLecturaVoz() {
  const disponible = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const [leyendo, setLeyendo] = useState(null);
  const actual = useRef(null);

  const detener = useCallback(() => {
    if (!disponible) return;
    actual.current = null;
    window.speechSynthesis.cancel();
    setLeyendo(null);
  }, [disponible]);

  const leer = useCallback((clave, texto) => {
    if (!disponible) return;
    if (actual.current === clave) { detener(); return; }
    window.speechSynthesis.cancel();
    const enunciado = new SpeechSynthesisUtterance(texto);
    const voz = vozEnEspanol();
    if (voz) enunciado.voice = voz;
    enunciado.lang = voz?.lang || 'es-MX';
    enunciado.rate = 0.95;
    const terminar = () => {
      if (actual.current !== clave) return; // ya empezó otra lectura
      actual.current = null;
      setLeyendo(null);
    };
    enunciado.onend = terminar;
    enunciado.onerror = terminar;
    actual.current = clave;
    setLeyendo(clave);
    window.speechSynthesis.speak(enunciado);
  }, [disponible, detener]);

  // Algunos navegadores cargan las voces después; pedirlas una vez las deja listas
  useEffect(() => {
    if (!disponible) return undefined;
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, [disponible]);

  return { disponible, leyendo, leer, detener };
}

export default useLecturaVoz;
