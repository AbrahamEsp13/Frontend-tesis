import React, { useId, useState } from 'react';
import Boton from '../ui/Boton';
import Campo from '../ui/Campo';
import { formatearFecha } from '../../utils/estadisticas';
import { textoPuntaje } from '../../utils/revisiones';


/** Lo que dijo el docente sobre una solicitud ya resuelta. */
export function ResultadoSolicitud({ solicitud, puntos, paraDocente = false }) {
  const aceptada = solicitud.estado === 'aceptada';
  return (
    <div className={`rounded-xl border p-3 text-sm ${aceptada
      ? 'border-green-200 dark:border-green-800/60 bg-green-50 dark:bg-green-900/20'
      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40'}`}>
      <p className={`flex items-center gap-1.5 font-bold ${aceptada ? 'text-green-800 dark:text-green-300' : 'text-gray-800 dark:text-gray-100'}`}>
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{aceptada ? 'task_alt' : 'do_not_disturb_on'}</span>
        {aceptada
          ? `Revisión aceptada: ahora vale ${textoPuntaje(solicitud.puntaje_nuevo, puntos)}`
          : 'Revisión rechazada: el puntaje se queda igual'}
      </p>
      {aceptada && solicitud.calificacion_anterior != null && solicitud.calificacion_nueva != null && (
        <p className="mt-0.5 text-gray-700 dark:text-gray-200">
          Calificación del intento: {solicitud.calificacion_anterior.toFixed(1)} → <strong>{solicitud.calificacion_nueva.toFixed(1)}</strong>
        </p>
      )}
      {solicitud.respuesta_docente && (
        <p className="mt-2 text-gray-700 dark:text-gray-200 whitespace-pre-wrap break-words">
          <span className="font-bold">{paraDocente ? 'Tu respuesta: ' : 'Tu docente: '}</span>{solicitud.respuesta_docente}
        </p>
      )}
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap break-words">
        {paraDocente ? 'Su argumento' : 'Tu argumento'}: «{solicitud.argumento}»
      </p>
    </div>
  );
}

/**
 * 6.8 Estudiante, en la revisión de su intento: pedir que el docente revise la calificación de una pregunta
 * en la que no obtuvo el puntaje completo, explicando por qué su respuesta es válida. Mientras está pendiente
 * puede cambiar el argumento o retirarla; ya resuelta, ve la respuesta del docente.
 * `puede`: la pregunta admite una solicitud nueva. `restantes`: solicitudes que le quedan en el intento.
 */
function PedirRevision({ solicitud, puede, restantes, minimo = 15, maximo = 1500, puntos, enviar, retirar }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const ejecutar = async (accion) => {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      setAbierto(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (solicitud && solicitud.estado !== 'pendiente') return <ResultadoSolicitud solicitud={solicitud} puntos={puntos} />;

  if (abierto) {
    const corto = texto.trim().length < minimo;
    return (
      <form
        onSubmit={(e) => { e.preventDefault(); if (!corto) ejecutar(() => enviar(texto.trim())); }}
        className="rounded-xl border border-marca-200 dark:border-marca-800 bg-marca-50/40 dark:bg-marca-900/10 p-3"
      >
        <label htmlFor={id} className="block text-sm font-bold text-gray-800 dark:text-gray-100 mb-1">
          ¿Por qué tu respuesta es válida?
        </label>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          Explícalo con tus palabras y, si puedes, cita el material. Tu docente decidirá si ajusta el puntaje.
        </p>
        <Campo id={id} como="textarea" rows={3} autoFocus value={texto} maxLength={maximo}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setAbierto(false); } }}
          className="resize-y" />
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {corto ? `Mínimo ${minimo} caracteres` : `${texto.length}/${maximo}`}
          </span>
          <div className="flex gap-2">
            <Boton variante="secundario" tamano="sm" onClick={() => setAbierto(false)} disabled={enviando}>Cancelar</Boton>
            <Boton type="submit" tamano="sm" icono="send" disabled={corto} cargando={enviando} textoCargando="Enviando...">
              {solicitud ? 'Guardar cambios' : 'Enviar a mi docente'}
            </Boton>
          </div>
        </div>
        {error && <p className="mt-2 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}
      </form>
    );
  }

  if (solicitud) {
    return (
      <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-900/20 p-3 text-sm">
        <p className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">hourglass_top</span>
          Pediste una revisión el {formatearFecha(solicitud.fecha)}: tu docente aún no responde
        </p>
        <p className="mt-1 text-gray-700 dark:text-gray-200 whitespace-pre-wrap break-words">«{solicitud.argumento}»</p>
        <div className="flex flex-wrap justify-end gap-2 mt-2">
          <Boton variante="sutilPeligro" tamano="sm" icono="undo" disabled={enviando} onClick={() => ejecutar(retirar)}>Retirar</Boton>
          <Boton variante="sutil" tamano="sm" icono="edit" onClick={() => { setTexto(solicitud.argumento); setError(null); setAbierto(true); }}>Cambiar argumento</Boton>
        </div>
        {error && <p className="mt-2 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}
      </div>
    );
  }

  if (!puede) return null;
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {restantes === 0 && <span className="text-xs text-gray-500 dark:text-gray-400">Ya pediste todas las revisiones permitidas en este intento.</span>}
      <Boton variante="sutil" tamano="sm" icono="rate_review" disabled={restantes === 0}
        onClick={() => { setTexto(''); setError(null); setAbierto(true); }}>
        Pedir revisión de la calificación
      </Boton>
    </div>
  );
}

export default PedirRevision;
