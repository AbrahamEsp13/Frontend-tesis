import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { resumenConfiguracion, textoMotivo } from '../../utils/configuracion';

function UnirseAClase({ unirse }) {
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    setEnviando(true);
    if (await unirse(codigo.trim())) setCodigo('');
    setEnviando(false);
  };

  return (
    <form onSubmit={enviar} className="flex gap-3">
      <input
        value={codigo}
        onChange={(e) => setCodigo(e.target.value.toUpperCase())}
        placeholder="Código de la clase"
        maxLength={20}
        className="flex-1 min-w-0 p-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-blue-500 font-mono tracking-widest dark:text-white"
      />
      <button type="submit" disabled={enviando || !codigo.trim()} className="py-3 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer border-none outline-none disabled:opacity-50 whitespace-nowrap">
        {enviando ? 'Uniendo...' : 'Unirme'}
      </button>
    </form>
  );
}

function VistaPanelEstudiante({ listaHistorial, cargandoHistorial, intentarIniciarExamen, clases, cargandoClases, unirse, salir, misResultados = [], verMisResultados }) {
  const [confirmarSalida, setConfirmarSalida] = useState(null);
  const resultadoDe = (examenId) => misResultados.find((g) => g.cuestionarioId === examenId);

  // Desde una notificación (4.8): se lleva la vista a esa evaluación y se resalta
  const resaltada = useLocation().state?.examen ?? null;
  const hayResaltada = !cargandoHistorial && listaHistorial.some((r) => r.id === resaltada);
  useEffect(() => {
    if (hayResaltada) document.getElementById(`evaluacion-${resaltada}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [hayResaltada, resaltada]);

  return (
    <div>
      <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">Evaluaciones Disponibles</h2>
      <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-xl">A continuación encontrarás las evaluaciones que tus docentes publicaron en tus clases. Selecciona una para comenzar. ¡Mucho éxito!</p>

      {/* MIS CLASES */}
      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-3xl p-6 mb-8 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-500">school</span> Mis clases
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Pide a tu docente el código de su clase para ver sus evaluaciones.</p>
        <UnirseAClase unirse={unirse} />

        {!cargandoClases && clases.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {clases.map((c) => (
              <span key={c.id} className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 border border-blue-100 dark:border-blue-800 rounded-full pl-4 pr-2 py-1.5 text-sm font-bold">
                {c.nombre} <span className="font-normal text-blue-600/70 dark:text-blue-400/70">· {c.docente}</span>
                {confirmarSalida === c.id ? (
                  <>
                    <button onClick={() => { setConfirmarSalida(null); salir(c.id); }} className="text-xs bg-red-600 text-white rounded-full px-2 py-0.5 border-none cursor-pointer">Salir</button>
                    <button onClick={() => setConfirmarSalida(null)} className="text-xs bg-transparent text-gray-500 border-none cursor-pointer">No</button>
                  </>
                ) : (
                  <button onClick={() => setConfirmarSalida(c.id)} className="flex text-blue-400 hover:text-red-600 bg-transparent border-none cursor-pointer outline-none" title="Salir de la clase">
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
      </div>

      {cargandoHistorial ? (
        <div className="flex flex-col items-center gap-4 text-gray-500 font-bold p-20 justify-center bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm">
          <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Buscando evaluaciones...
        </div>
      ) : listaHistorial.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 border p-10 rounded-3xl shadow-sm text-center border-gray-100 dark:border-gray-700">
          <span className="material-symbols-outlined text-5xl text-gray-300 mb-4 block animate-pulse">inbox</span>
          <p className="text-gray-500 dark:text-gray-400 font-medium m-0 max-w-sm mx-auto">
            {clases.length
              ? 'Tus docentes aún no han publicado evaluaciones en tus clases. Vuelve a intentarlo más tarde.'
              : 'Todavía no perteneces a ninguna clase. Únete con el código que te dé tu docente.'}
          </p>
        </div>
      ) : (
        listaHistorial.map((registro) => (
          <div key={registro.id} id={`evaluacion-${registro.id}`} className={`bg-white dark:bg-gray-800 border p-8 rounded-2xl mb-5 shadow-lg shadow-blue-500/5 transition-transform hover:-translate-y-1 ${registro.id === resaltada ? 'border-blue-500 ring-2 ring-blue-400 dark:border-blue-400' : 'border-blue-100 dark:border-gray-700'}`}>
            <div className="flex justify-between items-center mb-2 gap-4">
              <h3 className="m-0 text-2xl font-bold text-blue-800 dark:text-blue-300 flex items-center gap-3 leading-tight">
                <span className="material-symbols-outlined text-3xl">assignment</span>
                Evaluación: {registro.nombre_examen || registro.nombre_documento}
              </h3>
              <span className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-4 py-2 rounded-full text-sm font-bold border border-blue-100 dark:border-blue-800 whitespace-nowrap">
                {registro.preguntas_json.length} Preguntas
              </span>
            </div>
            {registro.clases?.length > 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px]">school</span> {registro.clases.join(', ')}
              </p>
            )}
            {/* Condiciones del docente (4.1): cierre, tiempo, intentos, respuestas */}
            {resumenConfiguracion(registro.configuracion, registro.mi_estado).length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {resumenConfiguracion(registro.configuracion, registro.mi_estado).map((chip) => (
                  <span key={chip.texto} className="flex items-center gap-1.5 text-sm bg-gray-50 dark:bg-gray-900/40 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1">
                    <span className="material-symbols-outlined text-[18px] text-blue-600 dark:text-blue-400" aria-hidden="true">{chip.icono}</span> {chip.texto}
                  </span>
                ))}
              </div>
            )}
            {resultadoDe(registro.id) && (
              <div className="flex flex-wrap items-center gap-3 mb-5 text-sm bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 rounded-xl px-4 py-2.5">
                <span className="material-symbols-outlined text-[18px] text-gray-400">grading</span>
                <span className="text-gray-600 dark:text-gray-300">
                  Tu mejor calificación: <strong className={resultadoDe(registro.id).mejor.calificacion >= 6 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>{resultadoDe(registro.id).mejor.calificacion.toFixed(1)}</strong>
                  {' '}· {resultadoDe(registro.id).intentos.length} {resultadoDe(registro.id).intentos.length === 1 ? 'intento' : 'intentos'}
                </span>
                <button onClick={verMisResultados} className="ml-auto text-blue-600 dark:text-blue-400 font-bold bg-transparent border-none cursor-pointer outline-none hover:underline">
                  Ver resultados
                </button>
              </div>
            )}
            {registro.mi_estado && !registro.mi_estado.puede_iniciar ? (
              <p className="w-full py-4 bg-gray-100 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 rounded-xl font-bold text-lg flex justify-center items-center gap-2 m-0">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">{registro.mi_estado.motivo === 'cerrado' ? 'event_busy' : 'block'}</span>
                {textoMotivo(registro.mi_estado.motivo)}
              </p>
            ) : (
              <button onClick={() => intentarIniciarExamen(registro)} className="w-full py-4 bg-green-600 hover:bg-green-700 text-white border-none rounded-xl cursor-pointer font-bold text-xl shadow-md transition-colors flex justify-center items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-green-300">
                <span className="material-symbols-outlined text-2xl">{registro.mi_estado?.en_curso ? 'resume' : 'play_circle'}</span>
                {registro.mi_estado?.en_curso ? 'Retomar Evaluación' : 'Iniciar Evaluación'}
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}

export default VistaPanelEstudiante;
