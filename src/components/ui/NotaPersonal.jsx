import React, { useId, useState } from 'react';
import Boton from './Boton';
import Campo from './Campo';

export const MAX_NOTA = 2000;

/** La nota ya guardada, de solo lectura (revisión cerrada, repaso, Mis notas). */
export function TextoNota({ texto, className = '' }) {
  return (
    <div className={`rounded-xl border border-sky-100 dark:border-sky-800/50 bg-sky-50 dark:bg-sky-900/20 p-3 ${className}`}>
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300 mb-1">
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">edit_note</span> Tu nota
      </p>
      <p className="m-0 text-sm text-gray-800 dark:text-gray-100 whitespace-pre-wrap break-words">{texto}</p>
    </div>
  );
}

/**
 * 6.7 Nota personal del estudiante en una pregunta de la revisión. Cerrada muestra la nota (o "Agregar nota");
 * abierta, un cuadro de texto con Guardar (también Ctrl+Enter), Cancelar (Escape) y Borrar.
 * `guardar(texto)` llama al backend y devuelve la nota guardada o null (lanza error si falla).
 */
function NotaPersonal({ nota, guardar }) {
  const id = useId();
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const abrir = () => {
    setTexto(nota?.texto ?? '');
    setError(null);
    setEditando(true);
  };

  const enviar = async (valor) => {
    setGuardando(true);
    setError(null);
    try {
      await guardar(valor);
      setEditando(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  if (!editando) {
    return nota ? (
      <div>
        <TextoNota texto={nota.texto} />
        <div className="flex justify-end mt-1">
          <Boton variante="sutil" tamano="sm" icono="edit" onClick={abrir}>Editar nota</Boton>
        </div>
      </div>
    ) : (
      <div className="flex justify-end">
        <Boton variante="sutil" tamano="sm" icono="edit_note" onClick={abrir}>Agregar nota</Boton>
      </div>
    );
  }

  const sinCambios = texto.trim() === (nota?.texto ?? '');
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (!sinCambios) enviar(texto); }}
      className="rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-900/10 p-3"
    >
      <label htmlFor={id} className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300 mb-2">
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">edit_note</span> Tu nota (solo tú la ves)
      </label>
      <Campo
        id={id}
        como="textarea"
        rows={3}
        autoFocus
        value={texto}
        maxLength={MAX_NOTA}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !sinCambios) { e.preventDefault(); enviar(texto); }
          if (e.key === 'Escape') { e.preventDefault(); setEditando(false); }
        }}
        placeholder="Lo que quieres recordar de esta pregunta: una regla, un ejemplo, por qué te equivocaste..."
        className="resize-y"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
        <span className="text-xs text-gray-500 dark:text-gray-400">{texto.length}/{MAX_NOTA} · Ctrl+Enter para guardar</span>
        <div className="flex flex-wrap gap-2">
          {nota && (
            <Boton variante="textoPeligro" tamano="sm" icono="delete" onClick={() => enviar('')} disabled={guardando}>Borrar</Boton>
          )}
          <Boton variante="secundario" tamano="sm" onClick={() => setEditando(false)} disabled={guardando}>Cancelar</Boton>
          <Boton type="submit" tamano="sm" icono="check" cargando={guardando} textoCargando="Guardando..." disabled={sinCambios}>Guardar</Boton>
        </div>
      </div>
      {error && <p className="mt-2 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}
    </form>
  );
}

export default NotaPersonal;
