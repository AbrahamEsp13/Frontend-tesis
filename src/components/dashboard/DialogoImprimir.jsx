import React, { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../ui/Modal';
import Boton from '../ui/Boton';
import MiniaturaHoja from '../impresion/MiniaturaHoja';
import ZonaImpresion from '../impresion/ZonaImpresion';
import VistaPreviaImpresion from '../impresion/VistaPreviaImpresion';
import { useFormatos } from '../../hooks/useFormatos';
import { useSesion } from '../../context/sesion';
import { HOJA_BLANCA, TAMANOS } from '../../utils/formatos';
import { exportarCsvPreguntas, exportarExamen, exportarGift } from '../../utils/exportarExamen';
import { RUTAS } from '../../rutas';
import { crearVersionesImpresas, versionesImpresas } from '../../api/cuestionarios';

const CANTIDADES = [1, 2, 3, 4];
const SIN_VERSIONES = { cantidad: 1, barajar_preguntas: true, barajar_opciones: true, equivalentes: false };

/** Lo que el docente eligió, en la forma en que el servidor guarda la configuración. */
const configuracionDe = (guardada) => ({ ...SIN_VERSIONES, ...(guardada ?? {}) });
const mismaConfiguracion = (a, b) => a.cantidad === b.cantidad && (a.cantidad === 1 || (
  a.barajar_preguntas === b.barajar_preguntas && a.barajar_opciones === b.barajar_opciones && !!a.equivalentes === !!b.equivalentes));

const SECCIONES = [
  { valor: 'examen', texto: 'Examen para los alumnos', detalle: 'Preguntas con opciones A, B, C, D; sin respuestas.' },
  { valor: 'respuestas', texto: 'Hoja de respuestas', detalle: 'Círculos para rellenar; así el cuadernillo se reutiliza.' },
  { valor: 'clave', texto: 'Clave del docente', detalle: 'Respuestas, puntos, retroalimentación y página del material.' },
];

/**
 * Imprimir o exportar un examen (4.5). Se elige el formato (uno del docente u "Hoja blanca"),
 * qué partes imprimir y el tamaño de hoja; el PDF se obtiene con "Guardar como PDF" del navegador.
 * También descarga el examen para Moodle (GIFT), en CSV o la clave en .txt.
 */
function DialogoImprimir({ examen, cerrar }) {
  const id = useId();
  const navigate = useNavigate();
  const { usuario } = useSesion();
  const { formatos, cargando } = useFormatos();
  const [elegido, setElegido] = useState(null); // null = el predeterminado (o Hoja blanca)
  const [secciones, setSecciones] = useState({ examen: true, respuestas: false, clave: false });
  const [tamano, setTamano] = useState('carta');
  const [imprimiendo, setImprimiendo] = useState(false);
  const [previa, setPrevia] = useState(false); // 5.3: vista previa de todas las hojas antes de imprimir
  // 2.6: versiones impresas (A, B, C, D) guardadas en el servidor; null mientras cargan
  const [impresas, setImpresas] = useState(null);
  const [eleccion, setEleccion] = useState(SIN_VERSIONES);
  const [creando, setCreando] = useState(false);
  const [errorVersiones, setErrorVersiones] = useState(null);
  useEffect(() => {
    let vigente = true;
    versionesImpresas(examen.id)
      .then((datos) => { if (vigente) { setImpresas(datos); setEleccion(configuracionDe(datos.configuracion)); } })
      .catch(() => { if (vigente) setImpresas({ configuracion: null, versiones: null }); });
    return () => { vigente = false; };
  }, [examen.id]);
  const guardada = configuracionDe(impresas?.configuracion);
  const versionesPendientes = !!impresas && !mismaConfiguracion(eleccion, guardada);
  const tieneEquivalentes = (examen.preguntas_json ?? []).some((p) => p.variantes?.length);
  const cambiar = (campo, valor) => setEleccion((e) => ({ ...e, [campo]: valor }));

  const crearVersiones = async () => {
    setCreando(true);
    setErrorVersiones(null);
    try {
      const datos = await crearVersionesImpresas(examen.id, {
        cantidad: eleccion.cantidad, barajarPreguntas: eleccion.barajar_preguntas,
        barajarOpciones: eleccion.barajar_opciones, equivalentes: eleccion.equivalentes,
      });
      setImpresas(datos);
      setEleccion(configuracionDe(datos.configuracion));
    } catch (err) {
      setErrorVersiones(err.message);
    } finally {
      setCreando(false);
    }
  };

  const opciones = [HOJA_BLANCA, ...formatos];
  const seleccionado = elegido ?? (formatos.find((f) => f.predeterminado)?.id ?? HOJA_BLANCA.id);
  const formato = seleccionado === HOJA_BLANCA.id ? null : formatos.find((f) => f.id === seleccionado) ?? null;
  const algunaSeccion = Object.values(secciones).some(Boolean);
  const docente = usuario?.nombre ?? '';
  const trabajo = { formato, examen, docente, secciones, tamano, versiones: impresas?.versiones };

  return (
    <Modal abierto ancho="xl" className="rounded-3xl p-6 sm:p-8" aria-labelledby={`${id}-titulo`}>
      {imprimiendo && <ZonaImpresion trabajo={trabajo} alTerminar={() => setImprimiendo(false)} />}
      {previa && (
        <VistaPreviaImpresion
          trabajo={trabajo}
          imprimiendo={imprimiendo}
          alImprimir={() => setImprimiendo(true)}
          alCerrar={() => setPrevia(false)}
        />
      )}

      <div onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
        <h3 id={`${id}-titulo`} className="text-2xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-marca-500" aria-hidden="true">print</span> Imprimir o exportar
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{examen.nombre_examen || examen.nombre_documento}</p>

        {/* FORMATO */}
        <fieldset className="mb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <legend className="text-sm font-bold text-gray-700 dark:text-gray-200">Formato de la hoja</legend>
            <Boton variante="texto" tamano="sm" onClick={() => { cerrar(); navigate(RUTAS.formatos); }}>
              {formatos.length ? 'Administrar formatos' : 'Crear un formato con el logo de tu escuela'}
            </Boton>
          </div>
          {cargando ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Cargando tus formatos...</p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {opciones.map((op) => {
                const activo = seleccionado === op.id;
                return (
                  <label key={op.id} className={`shrink-0 p-2 rounded-xl border-2 cursor-pointer ${activo ? 'border-marca-500 bg-marca-50 dark:bg-marca-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                    <input type="radio" name={`${id}-formato`} className="sr-only" checked={activo} onChange={() => setElegido(op.id)} />
                    <MiniaturaHoja formato={op.id === HOJA_BLANCA.id ? null : op} examen={examen} docente={docente} ancho={190} alto={105} />
                    <span className="block mt-1.5 text-xs font-bold text-gray-800 dark:text-gray-100 max-w-[190px] truncate">
                      {op.nombre}{op.predeterminado ? ' (predeterminado)' : ''}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>

        {/* QUÉ IMPRIMIR */}
        <fieldset className="mb-5">
          <legend className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">¿Qué imprimir?</legend>
          <div className="grid sm:grid-cols-3 gap-2">
            {SECCIONES.map((s) => (
              <label key={s.valor} className={`flex items-start gap-2 p-3 rounded-xl border-2 cursor-pointer ${secciones[s.valor] ? 'border-marca-500 bg-marca-50 dark:bg-marca-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                <input type="checkbox" checked={secciones[s.valor]} onChange={(e) => setSecciones({ ...secciones, [s.valor]: e.target.checked })} className="mt-1 accent-marca-600" />
                <span>
                  <span className="block text-sm font-bold text-gray-900 dark:text-white">{s.texto}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">{s.detalle}</span>
                </span>
              </label>
            ))}
          </div>
          {secciones.clave && (secciones.examen || secciones.respuestas) && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">La clave sale en las últimas hojas: sepárala antes de repartir los exámenes.</p>
          )}
        </fieldset>

        {/* VERSIONES (2.6) */}
        <fieldset className="mb-5 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
          <legend className="text-sm font-bold text-gray-700 dark:text-gray-200 px-1">Versiones</legend>
          {!impresas ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Cargando las versiones...</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-3" role="radiogroup" aria-label="Número de versiones">
                {CANTIDADES.map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={eleccion.cantidad === n} onClick={() => cambiar('cantidad', n)}
                    className={`px-3 py-1.5 rounded-lg border-2 text-sm font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-marca-400 ${eleccion.cantidad === n ? 'border-marca-600 bg-marca-600 text-white' : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200'}`}>
                    {n === 1 ? 'Una sola' : `${n} (A a ${'ABCD'[n - 1]})`}
                  </button>
                ))}
              </div>
              {eleccion.cantidad > 1 && (
                <div className="space-y-1.5 mb-2">
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
                    <input type="checkbox" checked={eleccion.barajar_preguntas} onChange={(e) => cambiar('barajar_preguntas', e.target.checked)} className="accent-marca-600" />
                    Otro orden de las preguntas
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
                    <input type="checkbox" checked={eleccion.barajar_opciones} onChange={(e) => cambiar('barajar_opciones', e.target.checked)} className="accent-marca-600" />
                    Otro orden de las opciones
                  </label>
                  {tieneEquivalentes && (
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
                      <input type="checkbox" checked={!!eleccion.equivalentes} onChange={(e) => cambiar('equivalentes', e.target.checked)} className="accent-marca-600" />
                      Usar las preguntas equivalentes (la B lleva todas)
                    </label>
                  )}
                </div>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400">
                La A es siempre el examen original. Cada versión sale con su examen, su hoja de respuestas (la versión ya va marcada y la reconoce
                la calificación con foto) y su clave. Reimprimir da las mismas versiones.
              </p>
              {versionesPendientes && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Boton onClick={crearVersiones} cargando={creando} textoCargando="Creando...">
                    {eleccion.cantidad === 1 ? 'Quitar las versiones' : guardada.cantidad > 1 ? 'Crear versiones nuevas' : 'Crear versiones'}
                  </Boton>
                  {guardada.cantidad > 1 && (
                    <span className="text-xs text-amber-700 dark:text-amber-400 flex-1 min-w-[14rem]">
                      Reemplaza las versiones actuales: las hojas B, C y D que ya imprimiste dejarán de coincidir al calificarlas.
                    </span>
                  )}
                </div>
              )}
              {errorVersiones && <p className="mt-2 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{errorVersiones}</p>}
            </>
          )}
        </fieldset>

        <fieldset className="mb-5 flex flex-wrap items-center gap-4">
          <legend className="sr-only">Tamaño de hoja</legend>
          <span className="text-sm font-bold text-gray-700 dark:text-gray-200">Tamaño de hoja:</span>
          {TAMANOS.map((t) => (
            <label key={t.valor} className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
              <input type="radio" name={`${id}-tamano`} checked={tamano === t.valor} onChange={() => setTamano(t.valor)} className="accent-marca-600" /> {t.texto}
            </label>
          ))}
        </fieldset>

        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 flex items-start gap-1.5">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">info</span>
          <span>Primero verás todas las hojas con su número de página; desde ahí se abre el diálogo de impresión. Para obtener el PDF, elige <strong>Guardar como PDF</strong>. Si aparecen la fecha o la dirección de la página en los bordes, desactiva <strong>Encabezados y pies de página</strong> en Más opciones. Funciona mejor en Chrome o Edge.</span>
        </p>

        <div className="flex gap-3 mb-8">
          <Boton variante="secundario" onClick={cerrar} className="flex-1">Cerrar</Boton>
          <Boton
            icono="preview"
            disabled={!algunaSeccion || imprimiendo || cargando || !impresas || versionesPendientes}
            title={versionesPendientes ? 'Primero crea las versiones que elegiste' : undefined}
            onClick={() => setPrevia(true)}
            className="flex-1"
          >
            Vista previa e imprimir
          </Boton>
        </div>

        {/* ARCHIVOS */}
        <div className="border-t border-gray-100 dark:border-gray-700 pt-5">
          <h4 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-3">Exportar archivo</h4>
          <div className="flex flex-wrap gap-2">
            <Boton variante="secundario" icono="school" onClick={() => exportarGift(examen)} title="Banco de preguntas > Importar > Formato GIFT">
              Moodle (GIFT)
            </Boton>
            <Boton variante="secundario" icono="table" onClick={() => exportarCsvPreguntas(examen)}>Preguntas en CSV</Boton>
            <Boton variante="secundario" icono="description" onClick={() => exportarExamen(examen)}>Clave en texto (.txt)</Boton>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default DialogoImprimir;
