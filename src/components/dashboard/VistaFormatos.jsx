import React, { useEffect, useId, useState } from 'react';
import MiniaturaHoja from '../impresion/MiniaturaHoja';
import Modal from '../ui/Modal';
import { CAMPOS_ALUMNO, DATOS_EXAMEN, formatoNuevo } from '../../utils/formatos';
import { reducirLogo } from '../../utils/imagen';

const tarjeta = 'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm';
const campo = 'w-full p-2.5 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 dark:text-white text-sm';
const etiqueta = 'block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1';
const botonSecundario = 'flex items-center gap-1.5 py-2 px-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400';

// Examen de muestra para la vista previa
const EJEMPLO = {
  nombre_examen: 'Primer examen parcial',
  materia: 'Ciencias',
  preguntas_json: [
    { pregunta: '¿Cuál es la función principal de la mitocondria?', opciones: ['a) Producir energía', 'b) Sintetizar proteínas', 'c) Almacenar agua', 'd) Dividir la célula'], puntuacion: 2 },
    { pregunta: '¿Qué organelo contiene el material genético?', opciones: ['a) Ribosoma', 'b) Núcleo', 'c) Vacuola', 'd) Lisosoma'], puntuacion: 2 },
  ],
};

function PreguntasDeMuestra() {
  return (
    <div className="text-[10.5pt] text-gray-900 space-y-[4mm]">
      {EJEMPLO.preguntas_json.map((p, i) => (
        <div key={i}>
          <p className="font-semibold">{i + 1}. {p.pregunta} <span className="font-normal text-gray-600 text-[9pt]">(2 pts)</span></p>
          <p className="ml-[6mm] mt-[1mm] text-gray-700">A) … &nbsp; B) … &nbsp; C) … &nbsp; D) …</p>
        </div>
      ))}
    </div>
  );
}

function SelectorLogo({ id, texto, valor, cambiar, notificarError }) {
  const elegir = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    try {
      cambiar(await reducirLogo(archivo));
    } catch (err) {
      notificarError(err.message);
    }
  };
  return (
    <div>
      <span className={etiqueta}>{texto}</span>
      <div className="flex items-center gap-3">
        <div className="w-20 h-20 shrink-0 rounded-xl border border-dashed border-gray-300 dark:border-gray-600 bg-white flex items-center justify-center overflow-hidden">
          {valor ? <img src={valor} alt={texto} className="max-w-full max-h-full object-contain" /> : <span className="material-symbols-outlined text-gray-300" aria-hidden="true">image</span>}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={id} className={`${botonSecundario} justify-center`}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">upload</span> {valor ? 'Cambiar' : 'Subir'}
          </label>
          <input id={id} type="file" accept="image/png,image/jpeg,image/webp" onChange={elegir} className="sr-only" />
          {valor && <button type="button" onClick={() => cambiar(null)} className="text-xs font-bold text-red-600 dark:text-red-400 bg-transparent border-none cursor-pointer p-0">Quitar</button>}
        </div>
      </div>
    </div>
  );
}

/** Editor de un formato con vista previa de la hoja en vivo. */
function EditorFormato({ inicial, docente, guardar, cancelar }) {
  const id = useId();
  const [formato, setFormato] = useState(() => structuredClone(inicial));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const datos = formato.datos;

  const cambiar = (campoFormato, valor) => setFormato((f) => ({ ...f, [campoFormato]: valor }));
  const cambiarDatos = (campoDatos, valor) => setFormato((f) => ({ ...f, datos: { ...f.datos, [campoDatos]: valor } }));
  const cambiarLinea = (i, valor) => {
    const lineas = [...datos.lineas];
    lineas[i] = valor;
    cambiarDatos('lineas', lineas);
  };
  const alternarCampo = (valor) => cambiarDatos('campos', datos.campos.includes(valor)
    ? datos.campos.filter((c) => c !== valor)
    : CAMPOS_ALUMNO.map((c) => c.valor).filter((c) => c === valor || datos.campos.includes(c)));

  const enviar = async (e) => {
    e.preventDefault();
    if (!formato.nombre.trim()) {
      setError('Ponle un nombre al formato, por ejemplo el de la escuela o el turno.');
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      await guardar({ ...formato, datos: { ...datos, lineas: datos.lineas.map((l) => (l ?? '').trim()).filter(Boolean) } });
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 items-start">
      <div className={`${tarjeta} p-6 space-y-5`}>
        <div>
          <label htmlFor={`${id}-nombre`} className={etiqueta}>Nombre del formato</label>
          <input id={`${id}-nombre`} value={formato.nombre} maxLength={80} onChange={(e) => cambiar('nombre', e.target.value)} placeholder="Por ejemplo: Secundaria 12, turno matutino" className={campo} />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <SelectorLogo id={`${id}-logo-izq`} texto="Logo izquierdo" valor={formato.logo_izquierdo} cambiar={(v) => cambiar('logo_izquierdo', v)} notificarError={setError} />
          <SelectorLogo id={`${id}-logo-der`} texto="Logo derecho" valor={formato.logo_derecho} cambiar={(v) => cambiar('logo_derecho', v)} notificarError={setError} />
        </div>

        <div>
          <label htmlFor={`${id}-escuela`} className={etiqueta}>Nombre de la escuela</label>
          <input id={`${id}-escuela`} value={datos.escuela} maxLength={120} onChange={(e) => cambiarDatos('escuela', e.target.value)} className={campo} />
        </div>
        <div>
          <span className={etiqueta}>Líneas adicionales (opcional)</span>
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <input key={i} aria-label={`Línea ${i + 1}`} value={datos.lineas[i] ?? ''} maxLength={120} onChange={(e) => cambiarLinea(i, e.target.value)}
                placeholder={['Clave del centro de trabajo (CCT)', 'Turno y ciclo escolar', 'Dirección o lema'][i]} className={campo} />
            ))}
          </div>
        </div>

        <fieldset>
          <legend className={etiqueta}>Datos del examen</legend>
          <div className="grid grid-cols-2 gap-2">
            {DATOS_EXAMEN.map((d) => (
              <label key={d.valor} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
                <input type="checkbox" checked={!!datos.mostrar[d.valor]} onChange={(e) => cambiarDatos('mostrar', { ...datos.mostrar, [d.valor]: e.target.checked })} className="accent-blue-600" /> {d.texto}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={etiqueta}>Campos que llena el alumno</legend>
          <div className="grid grid-cols-2 gap-2">
            {CAMPOS_ALUMNO.map((c) => (
              <label key={c.valor} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
                <input type="checkbox" checked={datos.campos.includes(c.valor)} onChange={() => alternarCampo(c.valor)} className="accent-blue-600" /> {c.texto}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={`${id}-instrucciones`} className={etiqueta}>Instrucciones generales (opcional)</label>
          <textarea id={`${id}-instrucciones`} value={datos.instrucciones} maxLength={600} rows={3} onChange={(e) => cambiarDatos('instrucciones', e.target.value)}
            placeholder="Por ejemplo: Lee con atención y rellena el círculo de tu respuesta." className={`${campo} resize-y`} />
        </div>
        <div>
          <label htmlFor={`${id}-pie`} className={etiqueta}>Pie de página (opcional)</label>
          <input id={`${id}-pie`} value={datos.pie} maxLength={150} onChange={(e) => cambiarDatos('pie', e.target.value)} className={campo} />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Aparece abajo de cada hoja junto con "Página N de M" (en Chrome y Edge).</p>
        </div>

        <label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200 cursor-pointer">
          <input type="checkbox" checked={formato.predeterminado} onChange={(e) => cambiar('predeterminado', e.target.checked)} className="accent-blue-600" />
          Usar este formato de forma predeterminada al imprimir
        </label>

        {error && <p className="text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={cancelar} className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400">Cancelar</button>
          <button type="submit" disabled={guardando} className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-60">
            {guardando ? 'Guardando...' : 'Guardar formato'}
          </button>
        </div>
      </div>

      {/* VISTA PREVIA */}
      <div className="lg:sticky lg:top-24">
        <p className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">Vista previa de la primera hoja</p>
        <MiniaturaHoja formato={formato} examen={EJEMPLO} docente={docente} ancho={null} alto={null}>
          <PreguntasDeMuestra />
        </MiniaturaHoja>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Los datos del examen se llenan solos con el examen que imprimas.</p>
      </div>
    </form>
  );
}

/** La primera hoja de un formato en grande (al tocar su miniatura). */
function VistaAmpliada({ formato, docente, cerrar, editar }) {
  const id = useId();
  useEffect(() => {
    const alPresionar = (e) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [cerrar]);
  return (
    <Modal abierto ancho="xl" className="rounded-3xl p-5 sm:p-6" aria-labelledby={`${id}-titulo`}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 id={`${id}-titulo`} className="text-xl font-bold text-gray-900 dark:text-white truncate">{formato.nombre}</h3>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={editar} className={botonSecundario}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span> Editar
          </button>
          <button type="button" onClick={cerrar} aria-label="Cerrar" autoFocus
            className="w-10 h-10 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent border-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      </div>
      <MiniaturaHoja formato={formato} examen={EJEMPLO} docente={docente} ancho={null} alto={null}>
        <PreguntasDeMuestra />
      </MiniaturaHoja>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">Vista previa con un examen de muestra; al imprimir se usan los datos de tu examen.</p>
    </Modal>
  );
}

/**
 * Formatos de impresión del docente (4.5): encabezados con los logos y datos de su escuela,
 * para elegir al imprimir un examen.
 */
function VistaFormatos({ formatos, cargando, error, guardar, duplicar, eliminar, docente, notificar }) {
  const [editando, setEditando] = useState(null); // formato en edición (nuevo si id es null)
  const [porEliminar, setPorEliminar] = useState(null);
  const [ampliado, setAmpliado] = useState(null); // formato cuya vista previa se ve en grande

  const ejecutar = async (accion, mensajeError) => {
    try {
      await accion();
    } catch (err) {
      notificar(mensajeError, err.message, 'error');
    }
  };

  if (editando) {
    return (
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-6">
          {editando.id ? 'Editar formato' : 'Nuevo formato'}
        </h2>
        <EditorFormato
          inicial={editando}
          docente={docente}
          cancelar={() => setEditando(null)}
          guardar={async (formato) => {
            await guardar(formato);
            setEditando(null);
            notificar('Formato guardado', 'Ya puedes elegirlo al imprimir tus exámenes.', 'exito');
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {ampliado && <VistaAmpliada formato={ampliado} docente={docente} cerrar={() => setAmpliado(null)} editar={() => { setEditando(ampliado); setAmpliado(null); }} />}
      <div className={`${tarjeta} p-6 mb-8 flex flex-wrap justify-between items-center gap-4`}>
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Formatos de impresión</h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-xl">La parte de arriba de la hoja con los logos y los datos de tu escuela. Al imprimir un examen eliges uno de estos u hoja blanca.</p>
        </div>
        <button onClick={() => setEditando(formatoNuevo())} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-2xl shadow-lg shadow-blue-500/30 cursor-pointer flex items-center gap-2 border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
          <span className="material-symbols-outlined" aria-hidden="true">add</span> Nuevo formato
        </button>
      </div>

      {cargando ? (
        <div className={`${tarjeta} flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20`}>
          <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando tus formatos...
        </div>
      ) : error ? (
        <p className={`${tarjeta} p-10 text-center text-red-600 dark:text-red-400 font-bold`}>{error}</p>
      ) : formatos.length === 0 ? (
        <div className={`${tarjeta} p-10 text-center`}>
          <span className="material-symbols-outlined text-5xl text-gray-300 mb-3 block" aria-hidden="true">print</span>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">Aún no tienes formatos. Crea uno con el logo y el nombre de tu escuela para que tus exámenes impresos salgan con tu membrete.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {formatos.map((f) => (
            <div key={f.id} className={`${tarjeta} p-4 flex flex-col gap-3`}>
              <button type="button" onClick={() => setAmpliado(f)} aria-label={`Ver ${f.nombre} en grande`} title="Ver en grande"
                className="group relative block w-full p-0 bg-transparent border-none cursor-zoom-in rounded-md outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                <MiniaturaHoja formato={f} examen={EJEMPLO} docente={docente} ancho={null} alto={170} />
                <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg bg-gray-900/70 text-white text-xs font-bold px-2 py-1 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">zoom_in</span> Ver en grande
                </span>
              </button>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white truncate flex-1">{f.nombre}</h3>
                {f.predeterminado && <span className="text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 rounded-full px-2 py-0.5">Predeterminado</span>}
              </div>
              {porEliminar === f.id ? (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-700 dark:text-gray-200 flex-1">¿Eliminar este formato?</span>
                  <button onClick={() => { setPorEliminar(null); ejecutar(() => eliminar(f.id), 'No se pudo eliminar'); }} className="py-1.5 px-3 rounded-lg bg-red-600 text-white font-bold cursor-pointer border-none">Eliminar</button>
                  <button onClick={() => setPorEliminar(null)} className="py-1.5 px-3 rounded-lg bg-transparent text-gray-600 dark:text-gray-300 font-bold cursor-pointer border-none">No</button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setEditando(f)} className={botonSecundario}><span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span> Editar</button>
                  <button onClick={() => ejecutar(() => duplicar(f.id), 'No se pudo duplicar')} className={botonSecundario}><span className="material-symbols-outlined text-[18px]" aria-hidden="true">content_copy</span> Duplicar</button>
                  <button onClick={() => setPorEliminar(f.id)} className={`${botonSecundario} text-red-600 dark:text-red-400`} aria-label={`Eliminar ${f.nombre}`}><span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span></button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default VistaFormatos;
