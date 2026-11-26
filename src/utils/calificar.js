import { estaRespondida } from './tipos';

/** Puntos de una pregunta; si no tiene puntuación asignada, vale 1. */
export const puntosDePregunta = (pregunta) => Number(pregunta.puntuacion) || 1;

// La calificación de los intentos se calcula en el backend (calificacion.py).

/** true si el estudiante respondió todas las preguntas (una respuesta corta en blanco no cuenta). */
export const todasRespondidas = (preguntas, respuestas) =>
  preguntas.every((_, indice) => estaRespondida(respuestas[indice]));
