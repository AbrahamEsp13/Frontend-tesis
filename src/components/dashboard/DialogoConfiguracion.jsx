import React, { useEffect, useId, useState } from 'react';
import Modal from '../ui/Modal';
import { configurarCuestionario, estadoVariantes, generarVariantes } from '../../api/cuestionarios';
import { useSesion } from '../../context/sesion';
import { MODOS_RESPUESTAS, aValorFechaLocal, deValorFechaLocal } from '../../utils/configuracion';

const campo = 'w-full p-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 dark:text-white';
const etiqueta = 'block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1';
const ayuda = 'text-xs text-gray-500 dark:text-gray-400 mt-1';

/** Número entero positivo o null (vacío = sin límite). */
const numeroOpcional = (texto) => {
  const n = Number(texto);
  return texto === '' || !Number.isInteger(n) || n < 1 ? null : n;
};

/**
 * Docente: fecha límite, tiempo límite, intentos máximos y cuándo ve el estudiante las respuestas (4.1).
 * Se monta solo mientras está abierto, así cada apertura parte de la configuración guardada.
 */
function DialogoConfiguracion({ examen, cerrar, alGuardar, notificar }) {
  const id = useId();
  const actual = examen.configuracion ?? examen; // el historial del docente trae las columnas sueltas
  const [fecha, setFecha] = useState(aValorFechaLocal(actual.fecha_limite));
  const [tiempo, setTiempo] = useState(actual.tiempo_limite ? String(actual.tiempo_limite) : '');
  const [intentos, setIntentos] = useState(actual.intentos_maximos ? String(actual.intentos_maximos) : '');
  const [modo, setModo] = useState(actual.mostrar_respuestas || 'al_entregar');
  const [barajarPreguntas, setBarajarPreguntas] = useState(!!actual.barajar_preguntas);
  const [barajarOpciones, setBarajarOpciones] = useState(!!actual.barajar_opciones);
  const [equivalentes, setEquivalentes] = useState(!!actual.preguntas_equivalentes);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const { actualizarUsuario } = useSesion();
  // 2.6: cuántas preguntas tienen su versión equivalente (null mientras carga)
  const [variantes, setVariantes] = useState(null);
  const [generando, setGenerando] = useState(false);
  useEffect(() => {
    let vigente = true;
    estadoVariantes(examen.id).then((datos) => { if (vigente) setVariantes(datos); }).catch(() => {});
    return () => { vigente = false; };
  }, [examen.id]);

  const generar = async () => {
    setGenerando(true);
    setError(null);
    try {
      const datos = await generarVariantes(examen.id);
      setVariantes(datos);
      actualizarUsuario({ creditos_disponibles: datos.creditos_disponibles });
      const faltan = datos.pendientes > 0 ? ` Faltan ${datos.pendientes}: vuelve a pulsar para generarlas.` : '';
      notificar('Versiones generadas', `${datos.generadas} preguntas tienen ya su versión equivalente.${faltan}`, 'exito');
      alGuardar?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerando(false);
    }
  };

  const modoEfectivo = modo === 'despues_del_cierre' && !fecha ? 'al_entregar' : modo;

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const { configuracion } = await configurarCuestionario(examen.id, {
        fechaLimite: deValorFechaLocal(fecha),
        tiempoLimite: numeroOpcional(tiempo),
        intentosMaximos: numeroOpcional(intentos),
        mostrarRespuestas: modoEfectivo,
        barajarPreguntas,
        barajarOpciones,
        preguntasEquivalentes: equivalentes,
      });
      notificar('Configuración guardada', 'Los cambios ya aplican para tus estudiantes.', 'exito');
      alGuardar?.(configuracion);
      cerrar();
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  };

  return (
    <Modal abierto ancho="lg" className="rounded-3xl p-6 sm:p-8" aria-labelledby={`${id}-titulo`}>
      <form onSubmit={guardar} onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
        <h3 id={`${id}-titulo`} className="text-2xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-500" aria-hidden="true">tune</span> Configuración del examen
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{examen.nombre_examen || examen.nombre_documento}. Deja un campo vacío para no poner límite.</p>

        <div className="space-y-5">
          <div>
            <label htmlFor={`${id}-fecha`} className={etiqueta}>Fecha límite</label>
            <div className="flex gap-2">
              <input id={`${id}-fecha`} type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} className={campo} />
              {fecha && (
                <button type="button" onClick={() => setFecha('')} className="px-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-200 font-bold text-sm cursor-pointer border-none">
                  Quitar
                </button>
              )}
            </div>
            <p className={ayuda}>Después de esta fecha nadie puede iniciar el examen.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${id}-tiempo`} className={etiqueta}>Tiempo límite (minutos)</label>
              <input id={`${id}-tiempo`} type="number" min="1" max="600" inputMode="numeric" placeholder="Sin límite" value={tiempo} onChange={(e) => setTiempo(e.target.value)} className={campo} />
              <p className={ayuda}>Cuenta desde que el estudiante inicia; al llegar a cero se entrega solo.</p>
            </div>
            <div>
              <label htmlFor={`${id}-intentos`} className={etiqueta}>Intentos máximos</label>
              <input id={`${id}-intentos`} type="number" min="1" max="50" inputMode="numeric" placeholder="Sin límite" value={intentos} onChange={(e) => setIntentos(e.target.value)} className={campo} />
              <p className={ayuda}>Cada vez que inicia se usa un intento.</p>
            </div>
          </div>

          <fieldset>
            <legend className={etiqueta}>Versiones (en línea)</legend>
            <div className="space-y-2 mt-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={barajarPreguntas} onChange={(e) => setBarajarPreguntas(e.target.checked)} className="mt-1 accent-blue-600" />
                <span className="text-sm text-gray-800 dark:text-gray-100">Cambiar el orden de las <strong>preguntas</strong> para cada estudiante</span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={barajarOpciones} onChange={(e) => setBarajarOpciones(e.target.checked)} className="mt-1 accent-blue-600" />
                <span className="text-sm text-gray-800 dark:text-gray-100">Cambiar el orden de las <strong>opciones</strong> de cada pregunta</span>
              </label>
            </div>
            <p className={ayuda}>Cada intento recibe su propio orden; dificulta copiar. La calificación y los resultados no cambian. El examen impreso conserva el orden original.</p>
          </fieldset>

          <fieldset>
            <legend className={etiqueta}>Preguntas equivalentes</legend>
            <label className="flex items-start gap-3 cursor-pointer mt-2">
              <input type="checkbox" checked={equivalentes} onChange={(e) => setEquivalentes(e.target.checked)} className="mt-1 accent-blue-600" />
              <span className="text-sm text-gray-800 dark:text-gray-100">
                A cada estudiante le toca, en cada pregunta, la <strong>original o una versión equivalente</strong> escrita por la IA
              </span>
            </label>
            <div className="mt-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 flex flex-wrap items-center gap-3">
              <p className="flex-1 min-w-[12rem] text-sm text-gray-700 dark:text-gray-200">
                {variantes === null ? 'Revisando las versiones...' : (
                  <>
                    <strong>{variantes.listas} de {variantes.total}</strong> preguntas tienen versión equivalente.
                    {variantes.desactualizadas > 0 && ` ${variantes.desactualizadas} quedaron desactualizadas porque editaste la pregunta.`}
                  </>
                )}
              </p>
              {variantes && variantes.listas < variantes.total && (
                <button type="button" onClick={generar} disabled={generando} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer border-none disabled:opacity-60 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">auto_awesome</span>
                  {generando ? 'Generando...' : 'Generar versiones (1 crédito)'}
                </button>
              )}
            </div>
            <p className={ayuda}>Miden lo mismo con otros datos o redacción; se califican igual y cuentan como la misma pregunta en los resultados. Las preguntas sin versión se presentan siempre en su forma original. Revísalas en la vista del examen.</p>
          </fieldset>

          <fieldset>
            <legend className={etiqueta}>¿Cuándo ve el estudiante las respuestas?</legend>
            <div className="space-y-2 mt-2">
              {MODOS_RESPUESTAS.map((m) => {
                const deshabilitado = m.valor === 'despues_del_cierre' && !fecha;
                return (
                  <label key={m.valor} className={`flex items-start gap-3 p-3 rounded-xl border-2 ${modoEfectivo === m.valor ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'} ${deshabilitado ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input type="radio" name={`${id}-modo`} value={m.valor} checked={modoEfectivo === m.valor} disabled={deshabilitado} onChange={() => setModo(m.valor)} className="mt-1 accent-blue-600" />
                    <span>
                      <span className="block font-bold text-gray-900 dark:text-white text-sm">{m.texto}</span>
                      <span className="block text-xs text-gray-500 dark:text-gray-400">
                        {deshabilitado ? 'Primero pon una fecha límite.' : m.detalle}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        {error && <p className="mt-4 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{error}</p>}

        <div className="flex gap-3 mt-8">
          <button type="button" onClick={cerrar} className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            Cancelar
          </button>
          <button type="submit" disabled={guardando} className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-60">
            {guardando ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default DialogoConfiguracion;
