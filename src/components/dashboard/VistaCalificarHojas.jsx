import React, { useEffect, useId, useState } from 'react';
import { estudiantesParaHojas, leerHoja, registrarHoja } from '../../api/cuestionarios';
import { puntosDePregunta } from '../../utils/calificar';
import { reducirFoto } from '../../utils/imagen';
import { letra } from '../../utils/exportarExamen';
import { esCorta } from '../../utils/tipos';

const PUNTAJES_CORTA = [{ valor: 0, texto: '0' }, { valor: 0.5, texto: '½' }, { valor: 1, texto: '1' }];

const tarjeta = 'bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm';
const botonFoto = 'flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-bold cursor-pointer outline-none focus-within:ring-2 focus-within:ring-blue-400';

const ESTADOS = {
  dudosa: { texto: 'Dudosa', clase: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
  multiple: { texto: 'Dos marcas', clase: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' },
  vacia: { texto: 'En blanco', clase: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' },
};

/**
 * Calificar con foto (4.10): el docente fotografía la hoja de respuestas impresa, revisa lo que leyó
 * el servidor, elige al estudiante y registra el intento. Pensada también para el celular.
 * `examen` trae la clave (viene del historial del docente).
 */
function VistaCalificarHojas({ examen, volver }) {
  const id = useId();
  const preguntas = examen.preguntas_json;
  const [estudiantes, setEstudiantes] = useState(null);
  const [sePuedeLeer, setSePuedeLeer] = useState(true);
  const [versiones, setVersiones] = useState(['A']); // 2.6: versiones impresas del examen
  const [errorCarga, setErrorCarga] = useState(null);
  const [cola, setCola] = useState([]);            // fotos pendientes
  const [actual, setActual] = useState(null);      // { archivo, estado: 'leyendo'|'listo'|'error', vista, lectura, error }
  const [respuestas, setRespuestas] = useState({}); // { índice de pregunta: índice de opción | null } (editable)
  const [cortas, setCortas] = useState({}); // 4.2: { índice: 0 | 0.5 | 1 } de las respuestas escritas, las califica el docente
  const [estudianteId, setEstudianteId] = useState('');
  const [registrando, setRegistrando] = useState(false);
  const [registrados, setRegistrados] = useState([]);
  const [errorRegistro, setErrorRegistro] = useState(null);

  useEffect(() => {
    let vigente = true;
    estudiantesParaHojas(examen.id)
      .then((datos) => {
        if (!vigente) return;
        setEstudiantes(datos.estudiantes);
        setSePuedeLeer(datos.se_puede_leer);
        setVersiones(datos.versiones ?? ['A']);
      })
      .catch((err) => { if (vigente) setErrorCarga(err.message); });
    return () => { vigente = false; };
  }, [examen.id]);

  // version (2.6): leerla con esa versión impresa (el docente la corrige); sin ella, la que diga la hoja
  const leer = async (archivo, version = null) => {
    setActual({ archivo, estado: 'leyendo' });
    if (!version) setEstudianteId('');
    setErrorRegistro(null);
    try {
      const datos = await leerHoja(examen.id, await reducirFoto(archivo), version);
      setRespuestas(Object.fromEntries(datos.lectura.map((r) => [r.pregunta, r.indice])));
      setCortas({});
      setActual({
        archivo, estado: 'listo', vista: datos.vista, lectura: datos.lectura,
        // Las preguntas como se imprimieron en su versión (en la A, las del examen)
        preguntas: datos.preguntas_json ?? preguntas, version: datos.version ?? 'A', versionSinLeer: !!datos.version_sin_leer,
      });
    } catch (err) {
      setActual({ archivo, estado: 'error', error: err.message });
    }
  };

  const siguiente = (pendientes = cola) => {
    const [primera, ...resto] = pendientes;
    setCola(resto);
    if (primera) leer(primera);
    else setActual(null);
  };

  const agregarFotos = (e) => {
    const archivos = [...(e.target.files ?? [])];
    e.target.value = '';
    if (!archivos.length) return;
    if (actual) setCola((c) => [...c, ...archivos]);
    else siguiente([...cola, ...archivos]);
  };

  const registrar = async () => {
    setRegistrando(true);
    setErrorRegistro(null);
    try {
      const { intento, nombre_estudiante: nombre } = await registrarHoja(examen.id, { estudianteId: Number(estudianteId), respuestas, cortas, version: actual.version });
      setRegistrados((r) => [{ id: intento.id, nombre, calificacion: intento.calificacion }, ...r]);
      setEstudiantes((lista) => lista.map((e) => (e.id === Number(estudianteId) ? { ...e, intentos_en_papel: e.intentos_en_papel + 1 } : e)));
      siguiente();
    } catch (err) {
      setErrorRegistro(err.message);
    } finally {
      setRegistrando(false);
    }
  };

  // Calificación con lo que está marcado ahora (el servidor la vuelve a calcular al registrar)
  const enHoja = actual?.preguntas ?? preguntas; // 2.6: en el orden y con las opciones de su versión
  const total = enHoja.reduce((s, p) => s + puntosDePregunta(p), 0);
  const obtenido = enHoja.reduce((s, p, i) => s + (esCorta(p)
    ? (cortas[i] ?? 0) * puntosDePregunta(p)
    : (respuestas[i] != null && p.opciones[respuestas[i]] === p.respuesta_correcta ? puntosDePregunta(p) : 0)), 0);
  const porRevisar = actual?.lectura?.filter((r, i) => r.estado !== 'ok' && !esCorta(enHoja[i])).length ?? 0;
  const elegido = estudiantes?.find((e) => e.id === Number(estudianteId));

  const encabezado = (
    <div className={`${tarjeta} p-6 mb-6`}>
      <button onClick={volver} className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-blue-600 bg-transparent border-none cursor-pointer outline-none p-0 mb-3">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span> Resultados del examen
      </button>
      <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Calificar hojas con foto</h2>
      <p className="text-gray-500 dark:text-gray-400">{examen.nombre_examen || examen.nombre_documento} · {preguntas.length} preguntas</p>
    </div>
  );

  if (errorCarga) return <div className="max-w-5xl mx-auto">{encabezado}<p className={`${tarjeta} p-8 text-red-600 dark:text-red-400 font-bold`}>{errorCarga}</p></div>;
  if (!estudiantes) return <div className="max-w-5xl mx-auto">{encabezado}<p className={`${tarjeta} p-8 text-gray-500 dark:text-gray-400 font-bold`}>Cargando...</p></div>;

  const aviso = !sePuedeLeer
    ? 'Este examen tiene demasiadas preguntas (más de 80) u opciones para calificarse con foto.'
    : estudiantes.length === 0 ? 'Este examen no está asignado a una clase con estudiantes. Asígnalo a una clase para poder registrar sus calificaciones.' : null;

  return (
    <div className="max-w-5xl mx-auto pb-16">
      {encabezado}

      {aviso ? (
        <p className={`${tarjeta} p-8 text-gray-700 dark:text-gray-200`}>{aviso}</p>
      ) : (
        <>
          {/* CÓMO */}
          <details className={`${tarjeta} p-5 mb-6 text-sm text-gray-700 dark:text-gray-200`}>
            <summary className="font-bold cursor-pointer">Cómo tomar buenas fotos</summary>
            <ul className="list-disc pl-5 mt-3 space-y-1">
              <li>Imprime la <strong>hoja de respuestas</strong> desde "Imprimir / Exportar" del historial (trae las marcas negras de las esquinas).</li>
              <li>Toma la foto de frente, con buena luz y sin sombras fuertes; que se vean las <strong>cuatro marcas</strong> de las esquinas.</li>
              <li>La hoja puede estar girada; no importa. Evita que esté doblada o arrugada.</li>
              <li>Si editaste el examen después de imprimir (preguntas u opciones), vuelve a imprimir la hoja.</li>
              {versiones.length > 1 && <li>Este examen tiene versiones ({versiones.join(', ')}): cada hoja trae su versión marcada y se califica con su clave.</li>}
            </ul>
          </details>

          {/* FOTOS */}
          <div className={`${tarjeta} p-5 mb-6 flex flex-wrap items-center gap-3`}>
            <label htmlFor={`${id}-camara`} className={`${botonFoto} bg-blue-600 hover:bg-blue-700 text-white`}>
              <span className="material-symbols-outlined" aria-hidden="true">photo_camera</span> Tomar foto
            </label>
            <input id={`${id}-camara`} type="file" accept="image/*" capture="environment" onChange={agregarFotos} className="sr-only" />
            <label htmlFor={`${id}-archivos`} className={`${botonFoto} border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700`}>
              <span className="material-symbols-outlined" aria-hidden="true">photo_library</span> Elegir fotos
            </label>
            <input id={`${id}-archivos`} type="file" accept="image/*" multiple onChange={agregarFotos} className="sr-only" />
            {cola.length > 0 && <span className="text-sm font-bold text-gray-500 dark:text-gray-400">{cola.length} {cola.length === 1 ? 'foto pendiente' : 'fotos pendientes'}</span>}
          </div>

          {/* FOTO ACTUAL */}
          {actual?.estado === 'leyendo' && (
            <div className={`${tarjeta} p-12 mb-6 flex flex-col items-center gap-3 text-gray-500 dark:text-gray-400 font-bold`} aria-live="polite">
              <span className="material-symbols-outlined animate-spin text-5xl" aria-hidden="true">sync</span> Leyendo la hoja...
            </div>
          )}

          {actual?.estado === 'error' && (
            <div className={`${tarjeta} p-6 mb-6`} role="alert">
              <p className="font-bold text-red-600 dark:text-red-400 mb-4 flex items-start gap-2">
                <span className="material-symbols-outlined" aria-hidden="true">error</span> {actual.error}
              </p>
              <button onClick={() => siguiente()} className="py-2.5 px-5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none">
                {cola.length ? 'Descartar y seguir con la siguiente' : 'Descartar'}
              </button>
            </div>
          )}

          {actual?.estado === 'listo' && (
            <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-6 mb-6 items-start">
              <figure className={`${tarjeta} p-3`}>
                <img src={actual.vista} alt="Hoja enderezada con las respuestas leídas marcadas" className="w-full rounded-xl" />
                <figcaption className="text-xs text-gray-500 dark:text-gray-400 mt-2 px-1">
                  Verde: leída. Naranja: dudosa. Rojo: dos marcas. Compárala con la tabla y corrige si hace falta.
                </figcaption>
              </figure>

              <div className={`${tarjeta} p-5`}>
                <label htmlFor={`${id}-estudiante`} className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1">Estudiante</label>
                <select id={`${id}-estudiante`} value={estudianteId} onChange={(e) => setEstudianteId(e.target.value)}
                  className="w-full p-3 mb-1 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 dark:text-white">
                  <option value="">Elige al estudiante de esta hoja...</option>
                  {estudiantes.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre} ({e.clases.join(', ')}){e.intentos_en_papel ? ` · ya tiene ${e.intentos_en_papel} en papel` : ''}
                    </option>
                  ))}
                </select>
                {elegido?.intentos_en_papel > 0 && (
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-2">Este estudiante ya tiene una hoja registrada; si la registras, contará como otro intento.</p>
                )}

                {/* VERSIÓN IMPRESA (2.6) */}
                {versiones.length > 1 && (
                  <div className="mt-4">
                    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Versión de la hoja">
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-200 mr-1">Versión</span>
                      {versiones.map((letraVersion) => {
                        const activa = actual.version === letraVersion;
                        return (
                          <button key={letraVersion} type="button" role="radio" aria-checked={activa}
                            onClick={() => { if (!activa) leer(actual.archivo, letraVersion); }}
                            className={`w-9 h-8 rounded-lg border-2 text-sm font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${activa ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                            {letraVersion}
                          </button>
                        );
                      })}
                    </div>
                    {actual.versionSinLeer && (
                      <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mt-1">
                        No se reconoció la versión en la hoja: se usó la {actual.version}. Si es otra, elígela y se vuelve a leer.
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-baseline justify-between mt-4 mb-2">
                  <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200">Respuestas leídas</h3>
                  {porRevisar > 0 && <span className="text-xs font-bold text-amber-700 dark:text-amber-400">{porRevisar} por revisar</span>}
                </div>
                <ol className="max-h-[420px] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700 border border-gray-100 dark:border-gray-700 rounded-xl">
                  {enHoja.map((p, i) => {
                    const estado = actual.lectura[i]?.estado;
                    return (
                      <li key={i} className={`flex flex-wrap items-center gap-2 px-3 py-2 ${estado !== 'ok' ? 'bg-amber-50/60 dark:bg-amber-900/10' : ''}`}>
                        <span className="w-7 text-right font-bold text-gray-700 dark:text-gray-200">{i + 1}.</span>
                        {esCorta(p) ? (
                          <div role="radiogroup" aria-label={`Pregunta ${i + 1}, respuesta escrita: puntaje`} className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">Escrita:</span>
                            {PUNTAJES_CORTA.map((puntaje) => {
                              const marcado = (cortas[i] ?? 0) === puntaje.valor;
                              return (
                                <button key={puntaje.valor} type="button" role="radio" aria-checked={marcado}
                                  onClick={() => setCortas((c) => ({ ...c, [i]: puntaje.valor }))}
                                  className={`w-9 h-8 rounded-lg border-2 text-xs font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${marcado ? 'border-purple-600 bg-purple-600 text-white' : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                                  {puntaje.texto}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                        <div role="radiogroup" aria-label={`Pregunta ${i + 1}`} className="flex gap-1.5">
                          {p.opciones.map((_, j) => {
                            const marcada = respuestas[i] === j;
                            return (
                              <button key={j} type="button" role="radio" aria-checked={marcada}
                                onClick={() => setRespuestas((r) => ({ ...r, [i]: marcada ? null : j }))}
                                className={`w-8 h-8 rounded-full border-2 text-xs font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${marcada ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                                {letra(j)}
                              </button>
                            );
                          })}
                        </div>
                        )}
                        {!esCorta(p) && ESTADOS[estado] && <span className={`text-[11px] font-bold rounded-full px-2 py-0.5 ${ESTADOS[estado].clase}`}>{ESTADOS[estado].texto}</span>}
                        {respuestas[i] != null && p.opciones[respuestas[i]] === p.respuesta_correcta && (
                          <span className="material-symbols-outlined text-[18px] text-green-600 dark:text-green-400 ml-auto" aria-label="Correcta">check</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Toca una letra para cambiar la respuesta; tócala otra vez para dejarla en blanco.
                  {enHoja.some(esCorta) && ' Las respuestas escritas no se leen con la foto: califícalas tú (0, ½ o 1) al revisar el examen.'}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
                  <p className="text-sm text-gray-700 dark:text-gray-200">
                    Calificación: <strong className="text-lg">{total ? ((obtenido / total) * 10).toFixed(1) : '0.0'}</strong> ({obtenido}/{total} pts)
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => siguiente()} className="py-2.5 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-bold cursor-pointer border-none">
                      Descartar
                    </button>
                    <button type="button" onClick={registrar} disabled={!estudianteId || registrando}
                      className="py-2.5 px-5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold cursor-pointer border-none outline-none focus-visible:ring-2 focus-visible:ring-green-300 disabled:opacity-50 disabled:cursor-not-allowed">
                      {registrando ? 'Registrando...' : cola.length ? 'Registrar y siguiente' : 'Registrar'}
                    </button>
                  </div>
                </div>
                {errorRegistro && <p className="mt-3 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{errorRegistro}</p>}
              </div>
            </div>
          )}

          {!actual && registrados.length === 0 && (
            <p className={`${tarjeta} p-8 text-center text-gray-500 dark:text-gray-400`}>Toma o elige la foto de una hoja de respuestas para empezar.</p>
          )}

          {/* REGISTRADAS EN ESTA SESIÓN */}
          {registrados.length > 0 && (
            <div className={`${tarjeta} p-5`}>
              <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">Registradas ahora ({registrados.length})</h3>
              <ul className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
                {registrados.map((r) => (
                  <li key={r.id} className="flex justify-between py-2 text-gray-700 dark:text-gray-200">
                    <span>{r.nombre}</span><strong>{r.calificacion.toFixed(1)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default VistaCalificarHojas;
