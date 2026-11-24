import React, { useState } from 'react';
import Dialogo from '../ui/Dialogo';
import { useClases, useDetalleClase } from '../../hooks/useClases';

const tarjeta = 'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors';
const botonSecundario = 'flex items-center gap-2 py-2 px-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg cursor-pointer font-bold text-sm outline-none transition-colors';
const campo = 'w-full p-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 dark:text-white';

function FormularioNuevaClase({ crear, cancelar }) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    setEnviando(true);
    const clase = await crear({ nombre: nombre.trim(), descripcion: descripcion.trim() || null });
    setEnviando(false);
    if (clase) cancelar(clase);
  };

  return (
    <form onSubmit={enviar} className={`${tarjeta} p-6 mb-6 space-y-4`}>
      <h3 className="text-xl font-bold text-gray-900 dark:text-white">Nueva clase</h3>
      <input className={campo} placeholder="Nombre (p. ej. Programación 3A)" value={nombre} maxLength={100} onChange={(e) => setNombre(e.target.value)} autoFocus />
      <input className={campo} placeholder="Descripción (opcional)" value={descripcion} maxLength={300} onChange={(e) => setDescripcion(e.target.value)} />
      <div className="flex gap-3 justify-end">
        <button type="button" onClick={() => cancelar(null)} className={botonSecundario}>Cancelar</button>
        <button type="submit" disabled={enviando || !nombre.trim()} className="py-2 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-sm cursor-pointer border-none outline-none disabled:opacity-50">
          {enviando ? 'Creando...' : 'Crear clase'}
        </button>
      </div>
    </form>
  );
}

function EditarClase({ clase, guardar, cancelar }) {
  const [nombre, setNombre] = useState(clase.nombre);
  const [descripcion, setDescripcion] = useState(clase.descripcion || '');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    setEnviando(true);
    const ok = await guardar({ nombre: nombre.trim(), descripcion: descripcion.trim() || null });
    setEnviando(false);
    if (ok) cancelar();
  };

  return (
    <form onSubmit={enviar} className="flex-1 space-y-3">
      <input className={campo} value={nombre} maxLength={100} onChange={(e) => setNombre(e.target.value)} autoFocus aria-label="Nombre de la clase" />
      <input className={campo} value={descripcion} maxLength={300} placeholder="Descripción (opcional)" onChange={(e) => setDescripcion(e.target.value)} aria-label="Descripción" />
      <div className="flex gap-3">
        <button type="button" onClick={cancelar} className={botonSecundario}>Cancelar</button>
        <button type="submit" disabled={enviando || !nombre.trim()} className="py-2 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-sm cursor-pointer border-none outline-none disabled:opacity-50">
          {enviando ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}

function DetalleClase({ claseId, examenes, notificar, alCambiar, pedirConfirmacion, eliminarClase }) {
  const { detalle, cargando, asignar, quitarExamen, quitarEstudiante, regenerarCodigo, editar } =
    useDetalleClase({ claseId, notificar, alCambiar });
  const [examenElegido, setExamenElegido] = useState('');
  const [editando, setEditando] = useState(false);

  if (!detalle) {
    return (
      <div className={`${tarjeta} flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20`}>
        <span className="material-symbols-outlined animate-spin text-5xl">sync</span> {cargando ? 'Cargando clase...' : 'Sin datos'}
      </div>
    );
  }

  const { clase, estudiantes, cuestionarios } = detalle;
  const asignados = new Set(cuestionarios.map((c) => c.id));
  const disponibles = examenes.filter((ex) => !asignados.has(ex.id));

  const copiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(clase.codigo);
      notificar('Código copiado', `Comparte el código ${clase.codigo} con tus estudiantes para que se unan desde "Mis Evaluaciones".`, 'exito');
    } catch {
      notificar('Código de la clase', clase.codigo, 'exito');
    }
  };

  const asignarElegido = async () => {
    if (!examenElegido) return;
    if (await asignar(Number(examenElegido))) setExamenElegido('');
  };

  return (
    <div className="space-y-6">
      {/* CABECERA + CÓDIGO */}
      <div className={`${tarjeta} p-6`}>
        <div className="flex flex-wrap justify-between gap-4 items-start">
          {editando ? (
            <EditarClase clase={clase} guardar={editar} cancelar={() => setEditando(false)} />
          ) : (
          <>
          <div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{clase.nombre}</h3>
            {clase.descripcion && <p className="text-gray-500 dark:text-gray-400 mt-1">{clase.descripcion}</p>}
          </div>
          <div className="flex gap-4">
          <button onClick={() => setEditando(true)} className="flex items-center gap-1 text-sm text-gray-400 hover:text-blue-600 bg-transparent border-none cursor-pointer outline-none" title="Editar nombre y descripción">
            <span className="material-symbols-outlined text-[20px]">edit</span> Editar
          </button>
          <button
            onClick={() => pedirConfirmacion({
              titulo: '¿Eliminar clase?',
              mensaje: `Se borrará «${clase.nombre}». Los estudiantes dejarán de ver sus exámenes asignados. Los exámenes y las calificaciones se conservan.`,
              textoConfirmar: 'Sí, eliminar',
              accion: () => eliminarClase(clase.id),
            })}
            className="flex items-center gap-1 text-sm text-gray-400 hover:text-red-600 bg-transparent border-none cursor-pointer outline-none"
            title="Eliminar clase"
          >
            <span className="material-symbols-outlined text-[20px]">delete</span> Eliminar
          </button>
          </div>
          </>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl p-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">Código de acceso</div>
            <div className="text-3xl font-black tracking-[0.3em] text-blue-800 dark:text-blue-200 font-mono">{clase.codigo}</div>
          </div>
          <div className="flex-1" />
          <button onClick={copiarCodigo} className={botonSecundario}>
            <span className="material-symbols-outlined text-[18px]">content_copy</span> Copiar
          </button>
          <button
            onClick={() => pedirConfirmacion({
              titulo: '¿Generar un código nuevo?',
              mensaje: 'El código actual dejará de funcionar. Los estudiantes que ya se unieron se quedan en la clase.',
              textoConfirmar: 'Generar nuevo',
              accion: regenerarCodigo,
            })}
            className={botonSecundario}
          >
            <span className="material-symbols-outlined text-[18px]">autorenew</span> Nuevo código
          </button>
        </div>
      </div>

      {/* EXÁMENES ASIGNADOS */}
      <div className={`${tarjeta} p-6`}>
        <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-500">assignment</span> Exámenes asignados ({cuestionarios.length})
        </h4>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Los estudiantes de la clase solo ven los exámenes asignados que estén <strong>publicados</strong>.</p>

        <div className="flex gap-3 mb-4">
          <select value={examenElegido} onChange={(e) => setExamenElegido(e.target.value)} className={`${campo} cursor-pointer`} disabled={!disponibles.length}>
            <option value="">{disponibles.length ? 'Elige un examen de tu historial...' : 'Todos tus exámenes ya están asignados'}</option>
            {disponibles.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.nombre_examen || 'Examen sin título'} {ex.publicado ? '' : '(borrador)'}
              </option>
            ))}
          </select>
          <button onClick={asignarElegido} disabled={!examenElegido} className="py-2 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm cursor-pointer border-none outline-none disabled:opacity-50 whitespace-nowrap">
            Asignar
          </button>
        </div>

        {cuestionarios.length === 0 ? (
          <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-4">Aún no hay exámenes asignados a esta clase.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {cuestionarios.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <div className="flex-1">
                  <div className="font-bold text-gray-900 dark:text-white">{c.nombre_examen || 'Examen sin título'}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{c.materia || 'Materia General'}</div>
                </div>
                <span className={`text-xs px-3 py-1 rounded-full font-bold border ${c.publicado ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800' : 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800'}`}>
                  {c.publicado ? 'Publicado' : 'Borrador: no visible'}
                </span>
                <button onClick={() => quitarExamen(c.id)} className="text-gray-400 hover:text-red-600 bg-transparent border-none cursor-pointer outline-none" title="Quitar de la clase">
                  <span className="material-symbols-outlined text-[20px]">link_off</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ESTUDIANTES */}
      <div className={`${tarjeta} p-6`}>
        <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-500">group</span> Estudiantes ({estudiantes.length})
        </h4>
        {estudiantes.length === 0 ? (
          <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-4">
            Nadie se ha unido todavía. Comparte el código <strong className="font-mono">{clase.codigo}</strong> con tus estudiantes.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {estudiantes.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3">
                <span className="material-symbols-outlined text-gray-400">account_circle</span>
                <div className="flex-1">
                  <div className="font-bold text-gray-900 dark:text-white">{e.nombre}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{e.correo}</div>
                </div>
                <button
                  onClick={() => pedirConfirmacion({
                    titulo: '¿Quitar estudiante?',
                    mensaje: `${e.nombre} dejará de ver los exámenes de esta clase. Sus calificaciones anteriores se conservan.`,
                    textoConfirmar: 'Quitar',
                    accion: () => quitarEstudiante(e.id),
                  })}
                  className="text-gray-400 hover:text-red-600 bg-transparent border-none cursor-pointer outline-none"
                  title="Quitar de la clase"
                >
                  <span className="material-symbols-outlined text-[20px]">person_remove</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function VistaClases({ examenes, notificar }) {
  const { clases, cargando, cargar, crear, eliminar } = useClases({ notificar });
  const [seleccion, setSeleccion] = useState(null);
  const [creando, setCreando] = useState(false);
  const [confirmacion, setConfirmacion] = useState(null);

  // Si no hay una clase elegida (o se eliminó), se muestra la primera
  const claseActiva = clases.find((c) => c.id === seleccion) ?? clases[0] ?? null;

  const confirmar = async () => {
    const { accion } = confirmacion;
    setConfirmacion(null);
    await accion();
  };

  return (
    <div>
      <Dialogo
        abierto={!!confirmacion}
        icono="warning"
        color="red"
        titulo={confirmacion?.titulo}
        textoConfirmar={confirmacion?.textoConfirmar}
        onConfirmar={confirmar}
        onCancelar={() => setConfirmacion(null)}
      >
        {confirmacion?.mensaje}
      </Dialogo>

      {/* CABECERA */}
      <div className={`${tarjeta} flex flex-wrap justify-between items-center gap-4 mb-8 p-6`}>
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Clases</h2>
          <p className="text-gray-500 dark:text-gray-400">Crea grupos, comparte su código y asigna exámenes solo a quienes deben verlos.</p>
        </div>
        {!creando && (
          <button onClick={() => setCreando(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-7 rounded-2xl shadow-lg shadow-blue-500/30 transition-all cursor-pointer flex items-center gap-2 border-none outline-none">
            <span className="material-symbols-outlined">add</span> Nueva clase
          </button>
        )}
      </div>

      {creando && (
        <FormularioNuevaClase
          crear={crear}
          cancelar={(nueva) => { setCreando(false); if (nueva) setSeleccion(nueva.id); }}
        />
      )}

      {cargando && !clases.length ? (
        <div className={`${tarjeta} flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20`}>
          <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando clases...
        </div>
      ) : !clases.length ? (
        !creando && (
          <div className={`${tarjeta} flex flex-col items-center text-center p-16`}>
            <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4">school</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aún no tienes clases</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md">
              Crea tu primera clase. Tus estudiantes se unirán con su código y solo verán los exámenes que asignes a esa clase.
            </p>
          </div>
        )
      ) : (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* LISTA DE CLASES */}
          <div className="lg:w-72 shrink-0 space-y-3">
            {clases.map((c) => {
              const activa = c.id === claseActiva?.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSeleccion(c.id)}
                  className={`w-full text-left p-4 rounded-2xl border cursor-pointer outline-none transition-colors ${activa ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 hover:border-gray-300'}`}
                >
                  <div className="font-bold text-gray-900 dark:text-white">{c.nombre}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex gap-3">
                    <span className="font-mono">{c.codigo}</span>
                    <span>{c.num_estudiantes} estudiantes</span>
                    <span>{c.num_cuestionarios} exámenes</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* DETALLE */}
          <div className="flex-1 min-w-0">
            {claseActiva && (
              <DetalleClase
                key={claseActiva.id}
                claseId={claseActiva.id}
                examenes={examenes}
                notificar={notificar}
                alCambiar={cargar}
                pedirConfirmacion={setConfirmacion}
                eliminarClase={eliminar}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default VistaClases;
