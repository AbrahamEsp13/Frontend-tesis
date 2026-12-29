import { useEffect, useState } from 'react';
import { alCambiarInstalacion, esAppInstalada, esIOS, instalarApp, puedeInstalar } from '../utils/dispositivo';

/** 6.11 Instalar QuizAI como app: el aviso del navegador (Chrome, Edge, Android) o los pasos en iPhone. */
export function useInstalarApp() {
  const [disponible, setDisponible] = useState(puedeInstalar);
  const [instalada, setInstalada] = useState(esAppInstalada);

  useEffect(() => alCambiarInstalacion(() => {
    setDisponible(puedeInstalar());
    if (!puedeInstalar()) setInstalada(esAppInstalada());
  }), []);

  const instalar = async () => {
    const aceptada = await instalarApp();
    if (aceptada) setInstalada(true);
    return aceptada;
  };

  return { disponible, instalada, ios: esIOS(), instalar };
}

export default useInstalarApp;
