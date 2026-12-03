import React, { useId, useState } from 'react';
import Boton from '../ui/Boton';
import Campo from '../ui/Campo';
import { MOTIVOS_REPORTE } from '../../utils/reportes';

/**
 * Estudiante, en la revisión de su intento: avisa al docente que una pregunta parece estar mal.
 * `enviar({ motivo, comentario })` llama al backend (lanza error si falla).
 * Reportar de nuevo la misma pregunta actualiza el reporte anterior.
 */
function ReportarPregunta({ yaReportada = false, enviar }) {
  const idGrupo = useId();
  const [abierto, setAbierto] = useState(false);
  const [reportada, setReportada] = useState(yaReportada);
  const [motivo, setMotivo] = useState('');
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const confirmar = async (e) => {
    e.preventDefault();
    if (!motivo || enviando) return;
    setEnviando(true);
    setError('');
    try {
      await enviar({ motivo, comentario: comentario.trim() || null });
      setReportada(true);
      setAbierto(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto) {
    return (
      <div className="flex justify-end">
        <Boton variante="sutil" tamano="sm" icono="flag" onClick={() => setAbierto(true)}>
          {reportada ? 'Reportada: cambiar el reporte' : 'Reportar pregunta'}
        </Boton>
      </div>
    );
  }

  return (
    <form onSubmit={confirmar} className="rounded-xl p-4 border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/20">
      <fieldset>
        <legend id={idGrupo} className="flex items-center gap-1.5 text-sm font-bold text-amber-800 dark:text-amber-300 mb-3">
          <span className="material-symbols-outlined text-[18px]">flag</span> ¿Qué tiene de malo esta pregunta?
        </legend>
        <div className="space-y-2 mb-3" role="radiogroup" aria-labelledby={idGrupo}>
          {MOTIVOS_REPORTE.map((m) => (
            <label key={m.valor} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
              <input type="radio" name={`motivo-${idGrupo}`} value={m.valor} checked={motivo === m.valor} onChange={() => setMotivo(m.valor)} className="w-4 h-4 accent-amber-600 cursor-pointer" />
              {m.texto}
            </label>
          ))}
        </div>
      </fieldset>
      <Campo
        como="textarea"
        tamano="sm"
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
        maxLength={500}
        placeholder="Comentario para tu docente (opcional)"
        aria-label="Comentario para tu docente"
        className="mb-3 resize-y min-h-[60px]"
      />
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400 mb-3">{error}</p>}
      <div className="flex justify-end gap-2">
        <Boton variante="secundario" onClick={() => setAbierto(false)}>Cancelar</Boton>
        <Boton type="submit" variante="advertencia" disabled={!motivo} cargando={enviando} textoCargando="Enviando...">
          Enviar reporte
        </Boton>
      </div>
    </form>
  );
}

export default ReportarPregunta;
