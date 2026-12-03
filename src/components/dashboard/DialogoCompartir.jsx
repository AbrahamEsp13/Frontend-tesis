import React, { useId, useState } from 'react';
import Modal from '../ui/Modal';
import Boton from '../ui/Boton';
import Campo from '../ui/Campo';
import { MAX_DESCRIPCION, NIVELES_EDUCATIVOS } from '../../utils/comunidad';

/**
 * Docente: compartir un examen en la Comunidad (4.4) con su materia, nivel y descripción,
 * o actualizar esos datos y retirarlo si ya estaba compartido.
 * `compartir(datos)` y `retirar()` devuelven true si salió bien.
 */
function DialogoCompartir({ examen, cerrar, compartir, retirar }) {
  const id = useId();
  const yaCompartido = !!examen.compartido_comunidad;
  const [materia, setMateria] = useState(examen.materia || '');
  const [nivel, setNivel] = useState(examen.nivel_educativo || '');
  const [descripcion, setDescripcion] = useState(examen.descripcion_comunidad || '');
  const [confirmandoRetiro, setConfirmandoRetiro] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const ejecutar = async (accion) => {
    setEnviando(true);
    if (await accion()) cerrar();
    else setEnviando(false);
  };

  const guardar = (e) => {
    e.preventDefault();
    ejecutar(() => compartir({ materia: materia.trim(), nivelEducativo: nivel, descripcion: descripcion.trim() }));
  };

  return (
    <Modal abierto ancho="lg" className="rounded-3xl p-6 sm:p-8" aria-labelledby={`${id}-titulo`}>
      <form onSubmit={guardar} onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
        <h3 id={`${id}-titulo`} className="text-2xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-purple-500" aria-hidden="true">public</span>
          {yaCompartido ? 'En la Comunidad' : 'Compartir en la Comunidad'}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          {examen.nombre_examen || examen.nombre_documento}. Otros docentes podrán ver las preguntas con la clave,
          valorarlo y guardar una copia para editarla. Tus estudiantes, resultados y valoraciones de preguntas no se comparten.
        </p>

        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Campo id={`${id}-materia`} etiqueta="Materia" value={materia} maxLength={80} onChange={(e) => setMateria(e.target.value)} placeholder="Ej. Biología" />
            <Campo como="select" id={`${id}-nivel`} etiqueta="Nivel educativo" value={nivel} onChange={(e) => setNivel(e.target.value)}>
              <option value="">Sin especificar</option>
              {NIVELES_EDUCATIVOS.map((n) => <option key={n.valor} value={n.valor}>{n.nombre}</option>)}
            </Campo>
          </div>
          <Campo
            como="textarea"
            id={`${id}-descripcion`}
            etiqueta="Descripción (opcional)"
            value={descripcion}
            maxLength={MAX_DESCRIPCION}
            rows={3}
            onChange={(e) => setDescripcion(e.target.value)}
            className="resize-none"
            placeholder="Temas que cubre, para qué grupo lo usaste..."
            ayuda={`${descripcion.length} de ${MAX_DESCRIPCION} caracteres. Ayuda a que otros lo encuentren en la búsqueda.`}
          />
        </div>

        {yaCompartido && (
          <div className="mt-6 p-4 rounded-xl border border-red-100 dark:border-red-900/40 bg-red-50/50 dark:bg-red-900/10">
            {confirmandoRetiro ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <p className="text-sm text-red-800 dark:text-red-300 m-0 flex-1">Dejará de aparecer para otros docentes. Las copias que ya hicieron se conservan.</p>
                <div className="flex gap-2">
                  <Boton variante="secundario" tamano="sm" onClick={() => setConfirmandoRetiro(false)}>No</Boton>
                  <Boton variante="peligro" tamano="sm" disabled={enviando} onClick={() => ejecutar(retirar)}>Sí, retirar</Boton>
                </div>
              </div>
            ) : (
              <Boton variante="textoPeligro" tamano="sm" icono="public_off" onClick={() => setConfirmandoRetiro(true)} className="text-sm">
                Retirar de la Comunidad
              </Boton>
            )}
          </div>
        )}

        <div className="flex gap-3 mt-8">
          <Boton variante="secundario" onClick={cerrar} className="flex-1">Cancelar</Boton>
          <Boton variante="ia" type="submit" cargando={enviando} textoCargando="Guardando..." className="flex-1">
            {yaCompartido ? 'Guardar cambios' : 'Compartir'}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

export default DialogoCompartir;
