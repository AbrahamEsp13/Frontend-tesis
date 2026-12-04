import React, { useEffect, useId, useRef, useState } from 'react';
import { preguntarAlTutor, verConversacionTutor } from '../../api/tutor';
import Boton from '../ui/Boton';
import Campo from '../ui/Campo';
import { EsqueletoRenglones } from '../ui/Esqueleto';

const MAX_MENSAJE = 500;

/** Preguntas para empezar, según cómo le fue en la pregunta. */
function sugerencias({ corta, acerto }) {
  if (corta) return ['¿Qué le faltó a mi respuesta?', '¿Cómo sería una respuesta completa?', 'Explícamelo con un ejemplo'];
  if (acerto) return ['¿Por qué es correcta?', '¿Por qué las otras opciones no lo son?', 'Explícamelo con un ejemplo'];
  return ['¿Por qué mi respuesta es incorrecta?', '¿Por qué la correcta es esa?', 'Explícamelo con un ejemplo'];
}

function Mensaje({ rol, texto }) {
  const delTutor = rol === 'tutor';
  return (
    <li className={`flex ${delTutor ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${delTutor
        ? 'bg-white dark:bg-gray-800 border border-purple-100 dark:border-purple-800/50 text-gray-800 dark:text-gray-100 rounded-bl-md'
        : 'bg-purple-600 text-white rounded-br-md'}`}>
        <span className="sr-only">{delTutor ? 'Tutor: ' : 'Tú: '}</span>
        {texto}
      </div>
    </li>
  );
}

/**
 * 6.1 "¿Por qué?": chat corto con la IA sobre una pregunta del intento revisado. Solo el estudiante y solo si
 * el docente muestra las respuestas. El tutor explica con el fragmento del documento de la pregunta.
 * La conversación se guarda (se retoma al volver); hay un límite por conversación y otro diario.
 */
function TutorPregunta({ intentoId, indice, corta = false, acerto = false }) {
  const idPanel = useId();
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState(null); // { mensajes, turnos_restantes, restantes, limite }
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(null); // el texto que se está enviando
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(null);
  const lista = useRef(null);
  const campo = useRef(null);

  useEffect(() => {
    if (!abierto || estado) return undefined;
    let vigente = true;
    setCargando(true);
    verConversacionTutor(intentoId, indice)
      .then((datos) => { if (vigente) setEstado(datos); })
      .catch((err) => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [abierto, estado, intentoId, indice]);

  // Al llegar un mensaje, se ve el último (dentro del panel, sin mover la página)
  useEffect(() => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight;
  }, [estado?.mensajes?.length, enviando]);

  const enviar = async (mensaje) => {
    const limpio = mensaje.trim();
    if (!limpio || enviando) return;
    setEnviando(limpio);
    setError(null);
    setTexto('');
    try {
      setEstado(await preguntarAlTutor(intentoId, indice, limpio));
    } catch (err) {
      setError(err.message);
      setTexto(limpio); // para reintentar sin volver a escribir
    } finally {
      setEnviando(null);
      campo.current?.focus();
    }
  };

  if (!abierto) {
    return (
      <Boton variante="contornoIa" tamano="sm" icono="school" onClick={() => setAbierto(true)} aria-expanded="false" aria-controls={idPanel}>
        ¿Por qué? Pregúntale al tutor
      </Boton>
    );
  }

  const mensajes = estado?.mensajes ?? [];
  const sinTurnos = estado?.turnos_restantes === 0;
  const sinCupo = estado?.restantes === 0;
  const bloqueado = !estado || sinTurnos || sinCupo;

  return (
    <section id={idPanel} aria-label="Tutor de esta pregunta"
      className="rounded-xl border border-purple-200 dark:border-purple-800/50 bg-purple-50/60 dark:bg-purple-900/10 p-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h4 className="flex items-center gap-1.5 text-sm font-bold text-purple-800 dark:text-purple-300">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">school</span> Tutor
          </h4>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
            Explica esta pregunta con el material del examen. Puede equivocarse: si algo no te cuadra, coméntalo con tu docente.
          </p>
        </div>
        <Boton variante="sutil" tamano="sm" icono="close" aria-label="Cerrar el tutor" aria-expanded="true" aria-controls={idPanel}
          onClick={() => setAbierto(false)} />
      </div>

      {cargando && !estado ? <EsqueletoRenglones renglones={2} texto="Cargando la conversación..." /> : (
        <>
          {(mensajes.length > 0 || enviando) && (
            <ul ref={lista} className="space-y-2 max-h-[22rem] overflow-y-auto mb-3 pr-1" aria-live="polite" aria-relevant="additions">
              {mensajes.map((m, i) => <Mensaje key={i} {...m} />)}
              {enviando && (
                <>
                  <Mensaje rol="estudiante" texto={enviando} />
                  <li className="flex items-center gap-2 text-xs font-bold text-purple-700 dark:text-purple-300" role="status">
                    <span className="material-symbols-outlined text-[16px] animate-spin motion-reduce:animate-none" aria-hidden="true">progress_activity</span>
                    El tutor está escribiendo...
                  </li>
                </>
              )}
            </ul>
          )}

          {mensajes.length === 0 && !enviando && estado && !sinCupo && (
            <div className="flex flex-wrap gap-2 mb-3">
              {sugerencias({ corta, acerto }).map((s) => (
                <button key={s} type="button" onClick={() => enviar(s)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold border border-purple-300 dark:border-purple-700 bg-white dark:bg-gray-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/30 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-purple-400">
                  {s}
                </button>
              ))}
            </div>
          )}

          {error && <p className="text-sm font-bold text-red-600 dark:text-red-400 mb-2" role="alert">{error}</p>}

          {sinTurnos ? (
            <p className="text-sm text-gray-600 dark:text-gray-400">Esta conversación llegó a su límite de preguntas. Si sigues con dudas, coméntalo con tu docente.</p>
          ) : sinCupo ? (
            <p className="text-sm text-gray-600 dark:text-gray-400">Ya le hiciste {estado.limite} preguntas al tutor hoy. Mañana podrás hacer más.</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); enviar(texto); }} className="flex items-end gap-2">
              <Campo
                como="textarea"
                tamano="sm"
                ref={campo}
                rows={1}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(texto); } }}
                maxLength={MAX_MENSAJE}
                disabled={bloqueado}
                placeholder="Escribe tu duda"
                aria-label="Tu pregunta al tutor"
                className="resize-none min-h-[40px] flex-1"
              />
              <Boton type="submit" variante="ia" tamano="md" icono="send" cargando={!!enviando} disabled={bloqueado || !texto.trim()} aria-label="Enviar pregunta" />
            </form>
          )}
          {estado && !sinTurnos && !sinCupo && (
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
              Te quedan {estado.turnos_restantes} {estado.turnos_restantes === 1 ? 'pregunta' : 'preguntas'} en esta conversación
              y {estado.restantes} de {estado.limite} hoy.
            </p>
          )}
        </>
      )}
    </section>
  );
}

export default TutorPregunta;
