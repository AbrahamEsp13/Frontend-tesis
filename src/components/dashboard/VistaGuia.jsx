import React, { useEffect, useState } from 'react';
import { regenerarGuia, verGuia } from '../../api/guia';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import { EsqueletoPagina } from '../ui/Esqueleto';

const textoPaginas = (paginas) => (!paginas ? null : paginas[0] === paginas[1] ? `Pág. ${paginas[0]}` : `Págs. ${paginas[0]}-${paginas[1]}`);

/**
 * 6.3 Guía de estudio de un examen: resumen por temas del material, sin preguntas ni respuestas.
 * El estudiante la ve si el docente la activó; el docente la ve siempre (vista previa) y puede pedir
 * otra redacción. La primera vez la genera la IA.
 */
function VistaGuia({ examenId, esDocente, volver, textoVolver }) {
  const [estado, setEstado] = useState({ id: null, datos: null, error: null });
  const [regenerando, setRegenerando] = useState(false);
  const [errorRegenerar, setErrorRegenerar] = useState(null);

  useEffect(() => {
    let vigente = true;
    verGuia(examenId)
      .then((datos) => { if (vigente) setEstado({ id: examenId, datos, error: null }); })
      .catch((err) => { if (vigente) setEstado({ id: examenId, datos: null, error: err.message }); });
    return () => { vigente = false; };
  }, [examenId]);

  const regenerar = async () => {
    setRegenerando(true);
    setErrorRegenerar(null);
    try {
      const datos = await regenerarGuia(examenId);
      setEstado({ id: examenId, datos, error: null });
    } catch (err) {
      setErrorRegenerar(err.message);
    } finally {
      setRegenerando(false);
    }
  };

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
          <p className="text-red-600 dark:text-red-400 font-bold">{error}</p>
        </Tarjeta>
      </div>
    );
  }
  if (!datos) {
    return <EsqueletoPagina texto="Preparando la guía de estudio (la primera vez tarda unos segundos)..." bloques={3} className="max-w-3xl mx-auto" />;
  }

  const { examen, guia } = datos;
  return (
    <div className="max-w-3xl mx-auto pb-16">
      {botonVolver}
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-marca-600 dark:text-marca-400">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">menu_book</span> Guía de estudio
      </p>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{examen.nombre_examen}</h2>
      {examen.materia && <p className="text-gray-500 dark:text-gray-400 mt-1">{examen.materia}</p>}

      {esDocente && (
        <Tarjeta className="mt-5 border-l-4 border-l-marca-500">
          <p className="text-sm text-gray-700 dark:text-gray-200">
            <strong>Vista previa.</strong>{' '}
            {datos.activa
              ? 'Tus estudiantes ven esta guía en sus evaluaciones.'
              : 'Tus estudiantes todavía no la ven: actívala en la configuración del examen.'}
            {' '}La escribe la IA solo con el material de donde salieron las preguntas, sin las preguntas ni sus respuestas.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <Boton variante="contornoIa" tamano="sm" icono="refresh" onClick={regenerar} cargando={regenerando} textoCargando="Generando..."
              disabled={datos.regeneraciones_restantes === 0}>
              Volver a generar
            </Boton>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {datos.regeneraciones_restantes === 0 ? 'Ya no quedan más por hoy.' : `Te quedan ${datos.regeneraciones_restantes} hoy; no gasta créditos.`}
            </span>
          </div>
          {errorRegenerar && <p className="mt-2 text-sm font-bold text-red-600 dark:text-red-400" role="alert">{errorRegenerar}</p>}
        </Tarjeta>
      )}

      {guia.introduccion && <p className="mt-6 text-gray-700 dark:text-gray-200 leading-relaxed">{guia.introduccion}</p>}

      <ol className="mt-6 space-y-4">
        {guia.temas.map((tema, i) => (
          <Tarjeta como="li" key={`${i}-${tema.titulo}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                <span className="text-marca-600 dark:text-marca-400 mr-2">{i + 1}.</span>{tema.titulo}
              </h3>
              {tema.paginas && (
                <span className="flex items-center gap-1 text-xs font-bold text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">auto_stories</span>
                  {textoPaginas(tema.paginas)} del material
                </span>
              )}
            </div>
            <p className="text-gray-700 dark:text-gray-200 leading-relaxed">{tema.resumen}</p>
            {tema.ideas_clave.length > 0 && (
              <>
                <h4 className="mt-4 mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Ideas clave</h4>
                <ul className="space-y-1.5">
                  {tema.ideas_clave.map((idea) => (
                    <li key={idea} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-200">
                      <span className="material-symbols-outlined text-[18px] text-marca-500 mt-px" aria-hidden="true">check_small</span>
                      <span>{idea}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Tarjeta>
        ))}
      </ol>

      <p className="mt-6 text-xs text-gray-500 dark:text-gray-400">
        Guía escrita por la IA con el material del curso. Puede tener errores: ante cualquier duda, consulta el material o a tu docente.
      </p>
    </div>
  );
}

export default VistaGuia;
