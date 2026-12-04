import React, { useEffect, useState } from 'react';
import { estadisticasGenerador } from '../../api/cuestionarios';
import { COMPLEJIDADES, buscarComplejidad } from '../../utils/complejidad';
import { MOTIVOS_VALORACION } from '../../utils/valoraciones';

import { EsqueletoRenglones } from '../ui/Esqueleto';
const porcentaje = (parte, total) => (total ? `${Math.round((parte / total) * 100)}%` : '—');

function Fila({ nombre, datos, destacada = false }) {
  return (
    <tr className={`border-t border-gray-100 dark:border-gray-700 ${destacada ? 'font-bold' : ''}`}>
      <th scope="row" className="py-2.5 pr-3 text-left font-bold text-gray-800 dark:text-gray-100">{nombre}</th>
      <td className="py-2.5 px-3 text-right tabular-nums">{datos.generadas}</td>
      <td className="py-2.5 px-3 text-right tabular-nums">{datos.valoradas} <span className="text-gray-400 font-normal">({porcentaje(datos.valoradas, datos.generadas)})</span></td>
      <td className="py-2.5 px-3 text-right tabular-nums">{porcentaje(datos.utiles, datos.valoradas)}</td>
      <td className="py-2.5 pl-3 text-right tabular-nums">{porcentaje(datos.con_cita_literal, datos.generadas)}</td>
    </tr>
  );
}

/**
 * Docente: calidad de las preguntas que la IA generó en sus exámenes, según sus propias
 * valoraciones ("¿Te sirve esta pregunta?" en la vista previa), por nivel de complejidad.
 */
function CalidadGenerador() {
  const [estado, setEstado] = useState({ datos: null, error: null });

  useEffect(() => {
    let vigente = true;
    estadisticasGenerador()
      .then((datos) => { if (vigente) setEstado({ datos, error: null }); })
      .catch((err) => { if (vigente) setEstado({ datos: null, error: err.message }); });
    return () => { vigente = false; };
  }, []);

  const { datos, error } = estado;
  const orden = [...COMPLEJIDADES.map((c) => c.valor), 'sin_dato'];
  const grupos = datos
    ? Object.entries(datos.por_complejidad).sort(([a], [b]) => orden.indexOf(a) - orden.indexOf(b))
    : [];
  const motivos = datos ? MOTIVOS_VALORACION.filter((m) => datos.total.motivos[m.valor] > 0) : [];

  return (
    <section className="pt-6 border-t border-gray-100 dark:border-gray-700" aria-labelledby="titulo-calidad">
      <h3 id="titulo-calidad" className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white mb-1">
        <span className="material-symbols-outlined text-marca-500">fact_check</span> Calidad de las preguntas generadas
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Según tus valoraciones. En la vista previa de cada examen responde "¿Te sirve esta pregunta?" para alimentar estos datos.
      </p>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {!datos && !error && <EsqueletoRenglones texto="Cargando..." renglones={2} />}
      {datos && datos.total.generadas === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400">Aún no tienes preguntas generadas por la IA.</p>
      )}

      {datos && datos.total.generadas > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-gray-600 dark:text-gray-300">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  <th scope="col" className="pb-2 pr-3 text-left font-bold">Complejidad</th>
                  <th scope="col" className="pb-2 px-3 text-right font-bold">Generadas</th>
                  <th scope="col" className="pb-2 px-3 text-right font-bold">Valoradas</th>
                  <th scope="col" className="pb-2 px-3 text-right font-bold">Útiles</th>
                  <th scope="col" className="pb-2 pl-3 text-right font-bold" title="Preguntas cuya cita al documento se encontró textualmente en el PDF">Cita literal</th>
                </tr>
              </thead>
              <tbody>
                {grupos.map(([valor, d]) => (
                  <Fila key={valor} nombre={buscarComplejidad(valor)?.nombre ?? 'Sin dato'} datos={d} />
                ))}
                {grupos.length > 1 && <Fila nombre="Total" datos={datos.total} destacada />}
              </tbody>
            </table>
          </div>
          {motivos.length > 0 && (
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-4">
              <span className="font-bold">Motivos de las no útiles:</span>{' '}
              {motivos.map((m) => `${m.texto} (${datos.total.motivos[m.valor]})`).join(' · ')}
            </p>
          )}
        </>
      )}
    </section>
  );
}

export default CalidadGenerador;
