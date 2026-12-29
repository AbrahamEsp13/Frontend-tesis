import React, { useId, useState } from 'react';
import Boton from '../ui/Boton';
import Campo from '../ui/Campo';
import { textoPuntaje } from '../../utils/revisiones';
import { formatearFecha } from '../../utils/estadisticas';

/**
 * 6.8 Docente: una solicitud de revisión pendiente con el argumento del estudiante, para aceptarla (puntaje
 * completo o medio) o rechazarla (con una explicación obligatoria). `resolver({ decision, puntaje, respuesta })`
 * llama al backend y lanza error si falla. `contexto` (opcional) va arriba: la pregunta y lo que respondió.
 */
function ResolverRevision({ solicitud, puntos, puntajeActual, resolver, contexto = null }) {
  const id = useId();
  const [respuesta, setRespuesta] = useState('');
  const [enviando, setEnviando] = useState(null); // 'completo' | 'medio' | 'rechazar'
  const [error, setError] = useState(null);

  const ejecutar = async (clave, datos) => {
    if (datos.decision === 'rechazar' && !respuesta.trim()) {
      setError('Escribe por qué rechazas la solicitud: el estudiante lo verá.');
      return;
    }
    setEnviando(clave);
    setError(null);
    try {
      await resolver({ ...datos, respuesta: respuesta.trim() });
    } catch (err) {
      setError(err.message);
      setEnviando(null);
    }
  };

  const puedeMedio = puntajeActual < 0.5;
  return (
    <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-900/10 p-4 text-sm">
      {contexto}
      <p className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">rate_review</span>
        {solicitud.estudiante ? `${solicitud.estudiante} pide` : 'El estudiante pide'} revisar la calificación
        <span className="font-normal text-xs text-gray-500 dark:text-gray-400">· {formatearFecha(solicitud.fecha)}</span>
      </p>
      <p className="mt-1 text-gray-800 dark:text-gray-100 whitespace-pre-wrap break-words">«{solicitud.argumento}»</p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Hoy vale {textoPuntaje(puntajeActual, puntos)}.</p>

      <label htmlFor={id} className="block mt-3 mb-1 text-xs font-bold text-gray-600 dark:text-gray-300">
        Respuesta para el estudiante (obligatoria si la rechazas)
      </label>
      <Campo id={id} como="textarea" rows={2} tamano="sm" value={respuesta} maxLength={1500}
        onChange={(e) => setRespuesta(e.target.value)} className="resize-y" />
      <div className="flex flex-wrap justify-end gap-2 mt-2">
        <Boton variante="textoPeligro" tamano="sm" icono="close" cargando={enviando === 'rechazar'} disabled={!!enviando}
          onClick={() => ejecutar('rechazar', { decision: 'rechazar' })}>
          Rechazar
        </Boton>
        {puedeMedio && (
          <Boton variante="secundario" tamano="sm" icono="contrast" cargando={enviando === 'medio'} disabled={!!enviando}
            onClick={() => ejecutar('medio', { decision: 'aceptar', puntaje: 0.5 })}>
            Aceptar con medio puntaje
          </Boton>
        )}
        <Boton variante="exito" tamano="sm" icono="check" cargando={enviando === 'completo'} disabled={!!enviando}
          onClick={() => ejecutar('completo', { decision: 'aceptar', puntaje: 1 })}>
          Aceptar ({puntos} {puntos === 1 ? 'punto' : 'puntos'})
        </Boton>
      </div>
      {error && <p className="mt-2 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}
    </div>
  );
}

export default ResolverRevision;
