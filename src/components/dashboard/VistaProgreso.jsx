import React from 'react';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { EsqueletoLista } from '../ui/Esqueleto';
import GraficaPromedios from './GraficaPromedios';
import GraficaEvolucion from './GraficaEvolucion';
import PanelLogros from './PanelLogros';
import { APROBATORIA } from '../../utils/estadisticas';
import { progresoPorMateria, textoTendencia } from '../../utils/progreso';

// La tendencia lleva ícono y texto (nunca solo el color); el color es de estado, no de serie.
const TENDENCIAS = {
  subiendo: { icono: 'trending_up', clases: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  bajando: { icono: 'trending_down', clases: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  estable: { icono: 'trending_flat', clases: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200' },
  sin_datos: { icono: 'more_horiz', clases: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' },
};

function ChipTendencia({ tendencia }) {
  const estilo = TENDENCIAS[tendencia.clave];
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${estilo.clases}`}>
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{estilo.icono}</span>
      {textoTendencia(tendencia)}
    </span>
  );
}

function Indicador({ titulo, children }) {
  return (
    <div>
      <span className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider text-xs block">{titulo}</span>
      {children}
    </div>
  );
}

const colorNota = (c) => (c >= APROBATORIA ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400');
const idMateria = (materia) => `materia-${encodeURIComponent(materia).replace(/%/g, '')}`;

/**
 * 6.5 Panel de progreso del estudiante: promedio y tendencia generales, promedio por materia y la evolución
 * de cada materia (cada evaluación con su mejor calificación). Se calcula con sus intentos.
 * 6.12: arriba, su racha de práctica y sus logros.
 */
function VistaProgreso({ intentos, cargando, error, revisar, irAEvaluaciones, logros = null, irATemas }) {
  const { materias, general } = progresoPorMateria(intentos);

  const encabezado = (
    <Tarjeta className="mb-8">
      <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Mi progreso</h2>
      <p className="text-gray-500 dark:text-gray-400">
        Cómo van tus calificaciones en cada materia. Cada evaluación cuenta una vez, con tu mejor intento.
      </p>
      {general.evaluaciones > 0 && (
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4 mt-5 text-sm">
          <Indicador titulo="Promedio general">
            <span className={`text-2xl font-black ${colorNota(general.promedio)}`}>{general.promedio.toFixed(1)}</span>
          </Indicador>
          <Indicador titulo="Evaluaciones">
            <span className="text-2xl font-black text-gray-900 dark:text-white">{general.evaluaciones}</span>
          </Indicador>
          <Indicador titulo="Aprobadas">
            <span className="text-2xl font-black text-gray-900 dark:text-white">{general.aprobadas}</span>
            <span className="text-gray-500 dark:text-gray-400"> de {general.evaluaciones}</span>
          </Indicador>
          <Indicador titulo="Tendencia">
            <span className="block mt-1"><ChipTendencia tendencia={general.tendencia} /></span>
          </Indicador>
        </div>
      )}
    </Tarjeta>
  );
  // 6.12: la constancia va siempre (también sin calificaciones: puede estar repasando)
  const cabecera = <>{encabezado}<PanelLogros logros={logros} irATemas={irATemas} /></>;

  if (cargando && !intentos.length) return <>{cabecera}<EsqueletoLista texto="Cargando tu progreso..." /></>;
  if (error) {
    return <>{cabecera}<Tarjeta relleno="ninguno" className="p-10 text-center text-red-600 dark:text-red-400 font-bold">{error}</Tarjeta></>;
  }
  if (!materias.length) {
    return (
      <>
        {cabecera}
        <Tarjeta relleno="ninguno" className="flex flex-col items-center text-center p-16">
          <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4" aria-hidden="true">monitoring</span>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aún no hay calificaciones</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">Cuando entregues evaluaciones, aquí verás tu promedio y cómo evoluciona en cada materia.</p>
          <Boton onClick={irAEvaluaciones}>Ir a mis evaluaciones</Boton>
        </Tarjeta>
      </>
    );
  }

  const irAMateria = (materia) => document.getElementById(idMateria(materia))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="pb-16">
      {cabecera}

      {materias.length > 1 && (
        <Tarjeta className="mb-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Promedio por materia</h3>
          <GraficaPromedios
            descripcion={`Promedio de tus mejores calificaciones en cada materia, de 0 a 10. La línea marcada es el ${APROBATORIA}.`}
            filas={materias.map((m) => ({
              clave: m.materia,
              etiqueta: m.materia,
              valor: m.promedio,
              detalle: `${m.evaluaciones.length} ${m.evaluaciones.length === 1 ? 'evaluación' : 'evaluaciones'}, ${m.aprobadas} aprobadas`,
              extras: [{ titulo: 'Evaluaciones', valor: m.evaluaciones.length }, { titulo: 'Aprobadas', valor: m.aprobadas }],
              alElegir: () => irAMateria(m.materia),
            }))}
          />
        </Tarjeta>
      )}

      <div className="space-y-6">
        {materias.map((m) => (
          <Tarjeta como="section" key={m.materia} id={idMateria(m.materia)} className="scroll-mt-24" aria-labelledby={`${idMateria(m.materia)}-titulo`}>
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <h3 id={`${idMateria(m.materia)}-titulo`} className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-marca-500" aria-hidden="true">book_2</span> {m.materia}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {m.evaluaciones.length} {m.evaluaciones.length === 1 ? 'evaluación' : 'evaluaciones'} · {m.aprobadas} {m.aprobadas === 1 ? 'aprobada' : 'aprobadas'}
                </p>
                <div className="mt-2"><ChipTendencia tendencia={m.tendencia} /></div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Promedio</div>
                <div className={`text-4xl font-black ${colorNota(m.promedio)}`}>{m.promedio.toFixed(1)}</div>
              </div>
            </div>
            <GraficaEvolucion evaluaciones={m.evaluaciones} materia={m.materia} alElegir={(e) => revisar(e.mejorIntentoId)} />
          </Tarjeta>
        ))}
      </div>
    </div>
  );
}

export default VistaProgreso;
