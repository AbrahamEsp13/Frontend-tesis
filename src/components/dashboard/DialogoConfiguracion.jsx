import React, { useEffect, useId, useState } from 'react';
import Modal from '../ui/Modal';
import Boton from '../ui/Boton';
import Campo, { Etiqueta } from '../ui/Campo';
import { configurarCuestionario, estadoVariantes, generarVariantes } from '../../api/cuestionarios';
import { useSesion } from '../../context/sesion';
import { MODOS_RESPUESTAS, aValorFechaLocal, deValorFechaLocal } from '../../utils/configuracion';
import { rutaGuia } from '../../rutas';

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
  const [guiaEstudio, setGuiaEstudio] = useState(!!actual.guia_estudio); // 6.3
  const [posicionGrupo, setPosicionGrupo] = useState(!!actual.posicion_grupo); // 6.13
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
        guiaEstudio,
        posicionGrupo,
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
          <span className="material-symbols-outlined text-marca-500" aria-hidden="true">tune</span> Configuración del examen
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{examen.nombre_examen || examen.nombre_documento}. Deja un campo vacío para no poner límite.</p>

        <div className="space-y-5">
          <div>
            <Etiqueta htmlFor={`${id}-fecha`}>Fecha límite</Etiqueta>
            <div className="flex gap-2">
              <Campo id={`${id}-fecha`} type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              {fecha && (
                <Boton variante="secundario" onClick={() => setFecha('')} className="px-3">
                  Quitar
                </Boton>
              )}
            </div>
            <p className={ayuda}>Después de esta fecha nadie puede iniciar el examen.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Campo
              id={`${id}-tiempo`} etiqueta="Tiempo límite (minutos)" type="number" min="1" max="600" inputMode="numeric" placeholder="Sin límite"
              value={tiempo} onChange={(e) => setTiempo(e.target.value)}
              ayuda="Cuenta desde que el estudiante inicia; al llegar a cero se entrega solo."
            />
            <Campo
              id={`${id}-intentos`} etiqueta="Intentos máximos" type="number" min="1" max="50" inputMode="numeric" placeholder="Sin límite"
              value={intentos} onChange={(e) => setIntentos(e.target.value)}
              ayuda="Cada vez que inicia se usa un intento."
            />
          </div>

          <fieldset>
            <Etiqueta como="legend">Versiones (en línea)</Etiqueta>
            <div className="space-y-2 mt-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={barajarPreguntas} onChange={(e) => setBarajarPreguntas(e.target.checked)} className="mt-1 accent-marca-600" />
                <span className="text-sm text-gray-800 dark:text-gray-100">Cambiar el orden de las <strong>preguntas</strong> para cada estudiante</span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={barajarOpciones} onChange={(e) => setBarajarOpciones(e.target.checked)} className="mt-1 accent-marca-600" />
                <span className="text-sm text-gray-800 dark:text-gray-100">Cambiar el orden de las <strong>opciones</strong> de cada pregunta</span>
              </label>
            </div>
            <p className={ayuda}>Cada intento recibe su propio orden; dificulta copiar. La calificación y los resultados no cambian. El examen impreso conserva el orden original.</p>
          </fieldset>

          <fieldset>
            <Etiqueta como="legend">Preguntas equivalentes</Etiqueta>
            <label className="flex items-start gap-3 cursor-pointer mt-2">
              <input type="checkbox" checked={equivalentes} onChange={(e) => setEquivalentes(e.target.checked)} className="mt-1 accent-marca-600" />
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
                <Boton variante="ia" icono="auto_awesome" onClick={generar} cargando={generando} textoCargando="Generando...">
                  Generar versiones (1 crédito)
                </Boton>
              )}
            </div>
            <p className={ayuda}>Miden lo mismo con otros datos o redacción; se califican igual y cuentan como la misma pregunta en los resultados. Las preguntas sin versión se presentan siempre en su forma original. Revísalas en la vista del examen.</p>
          </fieldset>

          <fieldset>
            <Etiqueta como="legend">Guía de estudio</Etiqueta>
            <label className="flex items-start gap-3 cursor-pointer mt-2">
              <input type="checkbox" checked={guiaEstudio} onChange={(e) => setGuiaEstudio(e.target.checked)} className="mt-1 accent-marca-600" />
              <span className="text-sm text-gray-800 dark:text-gray-100">
                Los estudiantes ven una <strong>guía de estudio</strong> antes de presentar: un resumen por temas del material, sin preguntas ni respuestas
              </span>
            </label>
            <p className={ayuda}>
              La escribe la IA con el material de donde salieron las preguntas (no gasta créditos).{' '}
              <a href={rutaGuia(examen.id)} target="_blank" rel="noreferrer" className="font-bold text-marca-600 dark:text-marca-400 hover:underline">
                Ver la guía<span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            </p>
          </fieldset>

          <fieldset>
            <Etiqueta como="legend">Posición en el grupo</Etiqueta>
            <label className="flex items-start gap-3 cursor-pointer mt-2">
              <input type="checkbox" checked={posicionGrupo} onChange={(e) => setPosicionGrupo(e.target.checked)} className="mt-1 accent-marca-600" />
              <span className="text-sm text-gray-800 dark:text-gray-100">
                Cada estudiante ve, de forma <strong>anónima</strong>, si su mejor calificación está por encima, cerca o por debajo del promedio del grupo
              </span>
            </label>
            <p className={ayuda}>
              Sin nombres ni lugares: solo el promedio del grupo y si está entre el 25 % más alto. Se muestra cuando lo han entregado al menos 5 estudiantes y, si el examen tiene fecha límite, después del cierre.
            </p>
          </fieldset>

          <fieldset>
            <Etiqueta como="legend">¿Cuándo ve el estudiante las respuestas?</Etiqueta>
            <div className="space-y-2 mt-2">
              {MODOS_RESPUESTAS.map((m) => {
                const deshabilitado = m.valor === 'despues_del_cierre' && !fecha;
                return (
                  <label key={m.valor} className={`flex items-start gap-3 p-3 rounded-xl border-2 ${modoEfectivo === m.valor ? 'border-marca-500 bg-marca-50 dark:bg-marca-900/20' : 'border-gray-200 dark:border-gray-700'} ${deshabilitado ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input type="radio" name={`${id}-modo`} value={m.valor} checked={modoEfectivo === m.valor} disabled={deshabilitado} onChange={() => setModo(m.valor)} className="mt-1 accent-marca-600" />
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
          <Boton variante="secundario" onClick={cerrar} className="flex-1">Cancelar</Boton>
          <Boton type="submit" cargando={guardando} textoCargando="Guardando..." className="flex-1">Guardar</Boton>
        </div>
      </form>
    </Modal>
  );
}

export default DialogoConfiguracion;
