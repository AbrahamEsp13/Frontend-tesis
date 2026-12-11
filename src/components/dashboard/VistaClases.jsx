import React, { useCallback, useState } from 'react';
import Dialogo from '../ui/Dialogo';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import Campo from '../ui/Campo';
import Insignia from '../ui/Insignia';
import { useClases, useDetalleClase } from '../../hooks/useClases';

import { EsqueletoLista, EsqueletoPagina } from '../ui/Esqueleto';
import DialogoQRClase from './DialogoQRClase';
import AjustesEstudiante from './AjustesEstudiante';
import { resumenAjustes } from '../../utils/ajustes';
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
    <Tarjeta como="form" onSubmit={enviar} className="mb-6 space-y-4">
      <h3 className="text-xl font-bold text-gray-900 dark:text-white">Nueva clase</h3>
      <Campo placeholder="Nombre (p. ej. Programación 3A)" aria-label="Nombre de la clase" value={nombre} maxLength={100} onChange={(e) => setNombre(e.target.value)} autoFocus />
      <Campo placeholder="Descripción (opcional)" aria-label="Descripción" value={descripcion} maxLength={300} onChange={(e) => setDescripcion(e.target.value)} />
      <div className="flex gap-3 justify-end">
        <Boton variante="secundario" onClick={() => cancelar(null)}>Cancelar</Boton>
        <Boton type="submit" disabled={!nombre.trim()} cargando={enviando} textoCargando="Creando...">Crear clase</Boton>
      </div>
    </Tarjeta>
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
      <Campo value={nombre} maxLength={100} onChange={(e) => setNombre(e.target.value)} autoFocus aria-label="Nombre de la clase" />
      <Campo value={descripcion} maxLength={300} placeholder="Descripción (opcional)" onChange={(e) => setDescripcion(e.target.value)} aria-label="Descripción" />
      <div className="flex gap-3">
        <Boton variante="secundario" onClick={cancelar}>Cancelar</Boton>
        <Boton type="submit" disabled={!nombre.trim()} cargando={enviando} textoCargando="Guardando...">Guardar</Boton>
      </div>
    </form>
  );
}

/**
 * 5.13: número de lista de un estudiante, editable. Se guarda al salir del campo o con Enter;
 * vacío lo quita. El servidor rechaza los repetidos.
 */
function NumeroLista({ estudiante, guardar }) {
  const [valor, setValor] = useState(estudiante.numero_lista ?? '');
  const [previo, setPrevio] = useState(estudiante.numero_lista);
  if (previo !== estudiante.numero_lista) { // llegó otro número del servidor
    setPrevio(estudiante.numero_lista);
    setValor(estudiante.numero_lista ?? '');
  }
  const confirmar = async () => {
    const numero = valor === '' ? null : Number(valor);
    if (numero === (estudiante.numero_lista ?? null)) return;
    if (numero !== null && !(Number.isInteger(numero) && numero >= 1 && numero <= 99)) {
      setValor(estudiante.numero_lista ?? '');
      return;
    }
    if (!(await guardar(estudiante.id, numero))) setValor(estudiante.numero_lista ?? '');
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      min="1"
      max="99"
      value={valor}
      onChange={(e) => setValor(e.target.value)}
      onBlur={confirmar}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      aria-label={`Número de lista de ${estudiante.nombre}`}
      title="Número de lista: lo rellena en la hoja de respuestas"
      placeholder="—"
      className="w-14 shrink-0 p-1.5 text-center font-bold tabular-nums rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-500/20 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    />
  );
}

/** Por número de lista; los que no tienen, al final por nombre. */
const porNumero = (a, b) => (a.numero_lista ?? 1000) - (b.numero_lista ?? 1000) || a.nombre.localeCompare(b.nombre, 'es');

function DetalleClase({ claseId, examenes, notificar, alCambiar, pedirConfirmacion, eliminarClase }) {
  const { detalle, cargando, asignar, quitarExamen, quitarEstudiante, regenerarCodigo, editar, cambiarNumero, numerarAlfabeticamente, guardarAjustes } =
    useDetalleClase({ claseId, notificar, alCambiar });
  const [examenElegido, setExamenElegido] = useState('');
  const [editando, setEditando] = useState(false);
  const [verQR, setVerQR] = useState(false); // 6.9
  const cerrarQR = useCallback(() => setVerQR(false), []);
  const [ajustando, setAjustando] = useState(null); // 6.10: id del estudiante cuyos ajustes se editan

  if (!detalle) {
    return (
      cargando ? <EsqueletoPagina texto="Cargando clase..." /> : (
        <Tarjeta relleno="ninguno" className="p-20 text-center text-gray-500 dark:text-gray-400 font-bold">Sin datos</Tarjeta>
      )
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
      <Tarjeta>
        <div className="flex flex-wrap justify-between gap-4 items-start">
          {editando ? (
            <EditarClase clase={clase} guardar={editar} cancelar={() => setEditando(false)} />
          ) : (
          <>
          <div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{clase.nombre}</h3>
            {clase.descripcion && <p className="text-gray-500 dark:text-gray-400 mt-1">{clase.descripcion}</p>}
          </div>
          <div className="flex gap-2">
            <Boton variante="sutil" tamano="sm" icono="edit" onClick={() => setEditando(true)} title="Editar nombre y descripción">
              Editar
            </Boton>
            <Boton
              variante="sutilPeligro"
              tamano="sm"
              icono="delete"
              onClick={() => pedirConfirmacion({
                titulo: '¿Eliminar clase?',
                mensaje: `Se borrará «${clase.nombre}». Los estudiantes dejarán de ver sus exámenes asignados. Los exámenes y las calificaciones se conservan.`,
                textoConfirmar: 'Sí, eliminar',
                accion: () => eliminarClase(clase.id),
              })}
              title="Eliminar clase"
            >
              Eliminar
            </Boton>
          </div>
          </>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 bg-marca-50 dark:bg-marca-900/20 border border-marca-100 dark:border-marca-800 rounded-2xl p-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-marca-700 dark:text-marca-300">Código de acceso</div>
            <div className="text-3xl font-black tracking-[0.3em] text-marca-800 dark:text-marca-200 font-mono">{clase.codigo}</div>
          </div>
          <div className="flex-1" />
          <Boton variante="secundario" icono="qr_code_2" onClick={() => setVerQR(true)} title="Mostrar el QR para que se unan con la cámara del celular">
            Mostrar QR
          </Boton>
          <Boton variante="secundario" icono="content_copy" onClick={copiarCodigo}>
            Copiar
          </Boton>
          <Boton
            variante="secundario"
            icono="autorenew"
            onClick={() => pedirConfirmacion({
              titulo: '¿Generar un código nuevo?',
              mensaje: 'El código actual dejará de funcionar. Los estudiantes que ya se unieron se quedan en la clase.',
              textoConfirmar: 'Generar nuevo',
              accion: regenerarCodigo,
            })}
          >
            Nuevo código
          </Boton>
        </div>
        <DialogoQRClase abierto={verQR} clase={clase} cerrar={cerrarQR} notificar={notificar} />
      </Tarjeta>

      {/* EXÁMENES ASIGNADOS */}
      <Tarjeta>
        <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-marca-500">assignment</span> Exámenes asignados ({cuestionarios.length})
        </h4>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Los estudiantes de la clase solo ven los exámenes asignados que estén <strong>publicados</strong>.</p>

        <div className="flex gap-3 mb-4">
          <Campo como="select" value={examenElegido} onChange={(e) => setExamenElegido(e.target.value)} disabled={!disponibles.length} aria-label="Examen para asignar">
            <option value="">{disponibles.length ? 'Elige un examen de tu historial...' : 'Todos tus exámenes ya están asignados'}</option>
            {disponibles.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.nombre_examen || 'Examen sin título'} {ex.publicado ? '' : '(borrador)'}
              </option>
            ))}
          </Campo>
          <Boton onClick={asignarElegido} disabled={!examenElegido}>
            Asignar
          </Boton>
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
                <Insignia color={c.publicado ? 'verde' : 'amarillo'}>
                  {c.publicado ? 'Publicado' : 'Borrador: no visible'}
                </Insignia>
                <Boton variante="sutilPeligro" icono="link_off" onClick={() => quitarExamen(c.id)} title="Quitar de la clase" aria-label="Quitar de la clase" />
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      {/* ESTUDIANTES */}
      <Tarjeta>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <h4 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-marca-500">group</span> Estudiantes ({estudiantes.length})
          </h4>
          {estudiantes.length > 1 && (
            <Boton
              variante="texto"
              tamano="sm"
              icono="sort_by_alpha"
              onClick={() => pedirConfirmacion({
                titulo: '¿Numerar por orden alfabético?',
                mensaje: 'Cada estudiante recibe su número según el orden de los nombres (1, 2, 3...). Si ya imprimieron hojas de respuestas con su número anterior, al calificarlas con foto se reconocerá a otro estudiante.',
                textoConfirmar: 'Numerar',
                accion: numerarAlfabeticamente,
              })}
            >
              Numerar por orden alfabético
            </Boton>
          )}
        </div>
        {estudiantes.length > 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            El número de lista lo rellenan en la hoja de respuestas impresa: con él, la calificación con foto reconoce a cada quien.
            Al unirse, cada estudiante recibe el siguiente número; puedes cambiarlo aquí.
          </p>
        )}
        {estudiantes.length === 0 ? (
          <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-4">
            Nadie se ha unido todavía. Comparte el código <strong className="font-mono">{clase.codigo}</strong> con tus estudiantes.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {[...estudiantes].sort(porNumero).map((e) => (
              <li key={e.id} className="py-3">
                <div className="flex items-center gap-3">
                <NumeroLista estudiante={e} guardar={cambiarNumero} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-gray-900 dark:text-white">{e.nombre}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{e.correo}</div>
                  {resumenAjustes(e.ajustes).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {resumenAjustes(e.ajustes).map((chip) => (
                        <Insignia key={chip.icono} color="morado" tamano="sm" icono={chip.icono}>{chip.texto}</Insignia>
                      ))}
                    </div>
                  )}
                </div>
                <Boton
                  variante="sutil"
                  icono="accessibility_new"
                  aria-expanded={ajustando === e.id}
                  onClick={() => setAjustando(ajustando === e.id ? null : e.id)}
                  title="Ajustes: tiempo extra, letra grande y lectura en voz alta"
                  aria-label={`Ajustes de ${e.nombre}`}
                />
                <Boton
                  variante="sutilPeligro"
                  icono="person_remove"
                  onClick={() => pedirConfirmacion({
                    titulo: '¿Quitar estudiante?',
                    mensaje: `${e.nombre} dejará de ver los exámenes de esta clase. Sus calificaciones anteriores se conservan.`,
                    textoConfirmar: 'Quitar',
                    accion: () => quitarEstudiante(e.id),
                  })}
                  title="Quitar de la clase"
                  aria-label={`Quitar a ${e.nombre} de la clase`}
                />
                </div>
                {ajustando === e.id && (
                  <AjustesEstudiante estudiante={e} guardar={guardarAjustes} cerrar={() => setAjustando(null)} />
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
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
      <Tarjeta className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Clases</h2>
          <p className="text-gray-500 dark:text-gray-400">Crea grupos, comparte su código y asigna exámenes solo a quienes deben verlos.</p>
        </div>
        {!creando && (
          <Boton tamano="lg" icono="add" onClick={() => setCreando(true)} className="shadow-lg shadow-marca-500/30">
            Nueva clase
          </Boton>
        )}
      </Tarjeta>

      {creando && (
        <FormularioNuevaClase
          crear={crear}
          cancelar={(nueva) => { setCreando(false); if (nueva) setSeleccion(nueva.id); }}
        />
      )}

      {cargando && !clases.length ? (
        <EsqueletoLista texto="Cargando clases..." />
      ) : !clases.length ? (
        !creando && (
          <Tarjeta relleno="ninguno" className="flex flex-col items-center text-center p-16">
            <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4">school</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aún no tienes clases</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md">
              Crea tu primera clase. Tus estudiantes se unirán con su código y solo verán los exámenes que asignes a esa clase.
            </p>
          </Tarjeta>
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
                  aria-current={activa || undefined}
                  className={`w-full text-left p-4 rounded-2xl border cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400 transition-colors ${activa ? 'bg-marca-50 dark:bg-marca-900/30 border-marca-300 dark:border-marca-700' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-500'}`}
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
