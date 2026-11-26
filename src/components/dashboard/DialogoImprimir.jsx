import React, { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../ui/Modal';
import MiniaturaHoja from '../impresion/MiniaturaHoja';
import ZonaImpresion from '../impresion/ZonaImpresion';
import { useFormatos } from '../../hooks/useFormatos';
import { useSesion } from '../../context/sesion';
import { HOJA_BLANCA, TAMANOS } from '../../utils/formatos';
import { exportarCsvPreguntas, exportarExamen, exportarGift } from '../../utils/exportarExamen';
import { RUTAS } from '../../rutas';

const SECCIONES = [
  { valor: 'examen', texto: 'Examen para los alumnos', detalle: 'Preguntas con opciones A, B, C, D; sin respuestas.' },
  { valor: 'respuestas', texto: 'Hoja de respuestas', detalle: 'Círculos para rellenar; así el cuadernillo se reutiliza.' },
  { valor: 'clave', texto: 'Clave del docente', detalle: 'Respuestas, puntos, retroalimentación y página del material.' },
];

const botonArchivo = 'flex items-center gap-2 py-2.5 px-4 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 font-bold text-sm cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400';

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

  const opciones = [HOJA_BLANCA, ...formatos];
  const seleccionado = elegido ?? (formatos.find((f) => f.predeterminado)?.id ?? HOJA_BLANCA.id);
  const formato = seleccionado === HOJA_BLANCA.id ? null : formatos.find((f) => f.id === seleccionado) ?? null;
  const algunaSeccion = Object.values(secciones).some(Boolean);
  const docente = usuario?.nombre ?? '';

  return (
    <Modal abierto ancho="xl" className="rounded-3xl p-6 sm:p-8" aria-labelledby={`${id}-titulo`}>
      {imprimiendo && (
        <ZonaImpresion
          trabajo={{ formato, examen, docente, secciones, tamano }}
          alTerminar={() => setImprimiendo(false)}
        />
      )}

      <div onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}>
        <h3 id={`${id}-titulo`} className="text-2xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-500" aria-hidden="true">print</span> Imprimir o exportar
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{examen.nombre_examen || examen.nombre_documento}</p>

        {/* FORMATO */}
        <fieldset className="mb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <legend className="text-sm font-bold text-gray-700 dark:text-gray-200">Formato de la hoja</legend>
            <button type="button" onClick={() => { cerrar(); navigate(RUTAS.formatos); }} className="text-sm font-bold text-blue-600 dark:text-blue-400 bg-transparent border-none cursor-pointer hover:underline p-0">
              {formatos.length ? 'Administrar formatos' : 'Crear un formato con el logo de tu escuela'}
            </button>
          </div>
          {cargando ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Cargando tus formatos...</p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {opciones.map((op) => {
                const activo = seleccionado === op.id;
                return (
                  <label key={op.id} className={`shrink-0 p-2 rounded-xl border-2 cursor-pointer ${activo ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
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
              <label key={s.valor} className={`flex items-start gap-2 p-3 rounded-xl border-2 cursor-pointer ${secciones[s.valor] ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                <input type="checkbox" checked={secciones[s.valor]} onChange={(e) => setSecciones({ ...secciones, [s.valor]: e.target.checked })} className="mt-1 accent-blue-600" />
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

        <fieldset className="mb-5 flex flex-wrap items-center gap-4">
          <legend className="sr-only">Tamaño de hoja</legend>
          <span className="text-sm font-bold text-gray-700 dark:text-gray-200">Tamaño de hoja:</span>
          {TAMANOS.map((t) => (
            <label key={t.valor} className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
              <input type="radio" name={`${id}-tamano`} checked={tamano === t.valor} onChange={() => setTamano(t.valor)} className="accent-blue-600" /> {t.texto}
            </label>
          ))}
        </fieldset>

        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 flex items-start gap-1.5">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">info</span>
          <span>Se abrirá el diálogo de impresión. Para obtener el PDF, elige <strong>Guardar como PDF</strong>. Si aparecen la fecha o la dirección de la página en los bordes, desactiva <strong>Encabezados y pies de página</strong> en Más opciones. Funciona mejor en Chrome o Edge.</span>
        </p>

        <div className="flex gap-3 mb-8">
          <button type="button" onClick={cerrar} className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            Cerrar
          </button>
          <button type="button" disabled={!algunaSeccion || imprimiendo || cargando} onClick={() => setImprimiendo(true)} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">print</span> Imprimir / PDF
          </button>
        </div>

        {/* ARCHIVOS */}
        <div className="border-t border-gray-100 dark:border-gray-700 pt-5">
          <h4 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-3">Exportar archivo</h4>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => exportarGift(examen)} className={botonArchivo} title="Banco de preguntas > Importar > Formato GIFT">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">school</span> Moodle (GIFT)
            </button>
            <button type="button" onClick={() => exportarCsvPreguntas(examen)} className={botonArchivo}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">table</span> Preguntas en CSV
            </button>
            <button type="button" onClick={() => exportarExamen(examen)} className={botonArchivo}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">description</span> Clave en texto (.txt)
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default DialogoImprimir;
