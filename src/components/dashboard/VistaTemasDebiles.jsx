import React, { useEffect, useState } from 'react';
import { verTemasDebiles } from '../../api/temasDebiles';
import Boton from '../ui/Boton';
import BotonPracticar from '../ui/BotonPracticar';
import Tarjeta from '../ui/Tarjeta';
import { EsqueletoPagina } from '../ui/Esqueleto';

const NIVELES = {
  repasar: {
    texto: 'Repasar', icono: 'priority_high', borde: 'border-l-red-500', barra: 'bg-red-500',
    chip: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  },
  reforzar: {
    texto: 'Reforzar', icono: 'trending_up', borde: 'border-l-amber-500', barra: 'bg-amber-500',
    chip: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  },
  bien: {
    texto: 'Bien', icono: 'check_circle', borde: 'border-l-green-500', barra: 'bg-green-500',
    chip: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  },
};

const textoPaginas = (inicio, fin) => (inicio == null ? null : !fin || fin === inicio ? `pág. ${inicio}` : `págs. ${inicio}-${fin}`);

/** "el tema «Herencia» (págs. 4-5 del material)" o "la página 2 del material". */
function queRepasar(grupo) {
  if (grupo.tipo === 'tema') {
    const paginas = grupo.paginas && textoPaginas(grupo.paginas[0], grupo.paginas[1]);
    return `el tema «${grupo.titulo}»${paginas ? ` (${paginas} del material)` : ''}`;
  }
  if (grupo.tipo === 'pagina') {
    const [inicio, fin] = grupo.paginas;
    return inicio === fin ? `la página ${inicio} del material` : `las páginas ${inicio} a ${fin} del material`;
  }
  return 'las preguntas que no vienen de una página del material';
}

function Grupo({ grupo }) {
  const nivel = NIVELES[grupo.nivel];
  const paginas = grupo.tipo === 'tema' && grupo.paginas ? textoPaginas(grupo.paginas[0], grupo.paginas[1]) : null;
  return (
    <Tarjeta como="li" className={`border-l-4 ${nivel.borde}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">{grupo.titulo}</h3>
          {paginas && (
            <p className="flex items-center gap-1 text-xs font-bold text-gray-500 dark:text-gray-400 mt-0.5">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">auto_stories</span>
              {paginas.charAt(0).toUpperCase() + paginas.slice(1)} del material
            </p>
          )}
        </div>
        <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${nivel.chip}`}>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{nivel.icono}</span>
          {nivel.texto}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden" role="img"
          aria-label={`${grupo.porcentaje} % de aciertos`}>
          <div className={`h-full rounded-full ${nivel.barra}`} style={{ width: `${grupo.porcentaje}%` }} />
        </div>
        <span className="text-sm font-bold text-gray-700 dark:text-gray-200 whitespace-nowrap">
          {grupo.total - grupo.falladas} de {grupo.total} {grupo.total === 1 ? 'correcta' : 'correctas'}
        </span>
      </div>

      {grupo.errores.length > 0 && (
        <>
          <h4 className="mt-4 mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Lo que fallaste</h4>
          <ul className="space-y-3">
            {grupo.errores.map((error, i) => (
              <li key={`${i}-${error.pregunta}`} className="text-sm">
                <p className="flex items-start gap-2 text-gray-800 dark:text-gray-100">
                  <span className="material-symbols-outlined text-[18px] text-red-500 mt-px" aria-hidden="true">close</span>
                  <span>{error.pregunta}</span>
                </p>
                {error.cita && (
                  <blockquote className="mt-1.5 ml-6 pl-3 border-l-2 border-marca-300 dark:border-marca-700 text-gray-600 dark:text-gray-300 italic">
                    «{error.cita}»
                    {error.pagina != null && (
                      <span className="not-italic text-xs font-bold text-gray-500 dark:text-gray-400 ml-1">
                        ({textoPaginas(error.pagina, error.pagina_fin)})
                      </span>
                    )}
                  </blockquote>
                )}
              </li>
            ))}
          </ul>
          {grupo.errores_ocultos > 0 && (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Y {grupo.errores_ocultos} {grupo.errores_ocultos === 1 ? 'pregunta más' : 'preguntas más'}: revísalas en tu intento.
            </p>
          )}
        </>
      )}
    </Tarjeta>
  );
}

/**
 * 6.4 Mapa de temas débiles de un examen: los errores del estudiante agrupados por tema (con la guía de
 * estudio activa) o por página del material, del más débil al más fuerte, con qué repasar.
 */
function VistaTemasDebiles({ examenId, volver, textoVolver, revisar, irAGuia }) {
  const [estado, setEstado] = useState({ id: null, datos: null, error: null });

  useEffect(() => {
    let vigente = true;
    verTemasDebiles(examenId)
      .then((datos) => { if (vigente) setEstado({ id: examenId, datos, error: null }); })
      .catch((err) => { if (vigente) setEstado({ id: examenId, datos: null, error: err.message }); });
    return () => { vigente = false; };
  }, [examenId]);

  const actual = estado.id === examenId;
  const datos = actual ? estado.datos : null;
  const error = actual ? estado.error : null;

  const botonVolver = (
    <button onClick={volver} className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-marca-600 bg-transparent border-none cursor-pointer outline-none p-0 mb-3">
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span> {textoVolver}
    </button>
  );

  if (error) {
    return (
      <div className="max-w-3xl mx-auto">
        {botonVolver}
        <Tarjeta relleno="ninguno" className="p-10 text-center">
          <p className="text-gray-700 dark:text-gray-200 font-bold">{error}</p>
        </Tarjeta>
      </div>
    );
  }
  if (!datos) return <EsqueletoPagina texto="Preparando tu mapa de temas..." bloques={3} className="max-w-3xl mx-auto" />;

  const { examen, grupos } = datos;
  const primero = grupos.find((g) => g.nivel !== 'bien');
  const conErrores = grupos.filter((g) => g.nivel !== 'bien');
  const dominados = grupos.filter((g) => g.nivel === 'bien');

  return (
    <div className="max-w-3xl mx-auto pb-16">
      {botonVolver}
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-marca-600 dark:text-marca-400">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">insights</span> Temas débiles
      </p>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{examen.nombre_examen}</h2>
      {examen.materia && <p className="text-gray-500 dark:text-gray-400 mt-1">{examen.materia}</p>}

      {/* QUÉ REPASAR */}
      <Tarjeta className="mt-5">
        {primero ? (
          <>
            <p className="text-gray-800 dark:text-gray-100">
              Fallaste <strong>{datos.falladas} de {datos.preguntas}</strong> preguntas. Empieza por repasar{' '}
              <strong>{queRepasar(primero)}</strong>: acertaste {primero.total - primero.falladas} de {primero.total}.
            </p>
            {conErrores.length > 1 && (
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Después sigue con {conErrores.length === 2 ? 'el otro grupo' : `los otros ${conErrores.length - 1} grupos`} marcados abajo.
              </p>
            )}
          </>
        ) : (
          <p className="flex items-center gap-2 text-gray-800 dark:text-gray-100">
            <span className="material-symbols-outlined text-green-600 dark:text-green-400" aria-hidden="true">verified</span>
            No tienes errores pendientes en este examen: en tu último intento de cada pregunta respondiste bien.
          </p>
        )}
        <div className="flex flex-wrap items-start gap-3 mt-4">
          {datos.guia_activa && (
            <Boton variante="secundario" tamano="sm" icono="menu_book" onClick={irAGuia}>Guía de estudio</Boton>
          )}
          {datos.ultimo_intento_id && (
            <Boton variante="secundario" tamano="sm" icono="visibility" onClick={() => revisar(datos.ultimo_intento_id)}>
              Revisar mi último intento
            </Boton>
          )}
        </div>
        {primero && datos.ultimo_intento_id && (
          <BotonPracticar intentoId={datos.ultimo_intento_id} className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700" />
        )}
      </Tarjeta>

      <p className="mt-6 text-xs text-gray-500 dark:text-gray-400">
        {datos.agrupado_por === 'tema'
          ? 'Agrupado por los temas de la guía de estudio.'
          : 'Agrupado por la página del material de donde salió cada pregunta.'}
        {' '}Cada pregunta cuenta según tu último intento{datos.intentos > 1 ? ` (tienes ${datos.intentos})` : ''}.
      </p>

      {conErrores.length > 0 && (
        <ol className="mt-3 space-y-4">
          {conErrores.map((grupo) => <Grupo key={`${grupo.tipo}-${grupo.titulo}`} grupo={grupo} />)}
        </ol>
      )}

      {dominados.length > 0 && (
        <>
          <h3 className="mt-8 mb-3 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Sin errores</h3>
          <ul className="flex flex-wrap gap-2">
            {dominados.map((grupo) => (
              <li key={`${grupo.tipo}-${grupo.titulo}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
                {grupo.titulo}
                <span className="text-xs font-bold opacity-75">{grupo.total}/{grupo.total}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default VistaTemasDebiles;
