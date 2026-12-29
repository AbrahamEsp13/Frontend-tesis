import React from 'react';
import { COMPLEJIDADES } from '../../utils/complejidad';
import { TIPOS_PREGUNTA } from '../../utils/tipos';
import Boton from '../ui/Boton';
import Insignia from '../ui/Insignia';
import { Etiqueta } from '../ui/Campo';
import { pareceEscaneado, problemaRango, textoPaginasCapitulo } from '../../utils/rangoPaginas';

function VistaCrearExamen({
  nombreExamen, setNombreExamen,
  materia, setMateria,
  numPreguntas, setNumPreguntas,
  complejidad, setComplejidad,
  tipos = [], alternarTipo,
  archivo, setArchivo, 
  documento = null, analizandoDocumento = false, paginasEnAnalisis = null, errorAnalisis = null,
  capitulosElegidos = [], alternarCapitulo, limpiarCapitulos,
  paginaInicio = '', setPaginaInicio,
  paginaFin = '', setPaginaFin,
  tema = '', setTema,
  generarCuestionario, 
  cargando,
  creditos 
}) {
  
  const sinCreditos = creditos <= 0;
  const porCapitulos = capitulosElegidos.length > 0;
  const errorRango = porCapitulos ? null : problemaRango(paginaInicio, paginaFin, documento?.paginas_totales);
  const capitulos = documento?.capitulos || [];
  const estiloPagina = 'w-28 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100 dark:focus:ring-marca-900/40 transition-all font-bold text-center text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500';

  const listaMaterias = [
    "Matemáticas", "Física", "Química", "Biología", 
    "Historia", "Geografía", "Literatura y Lenguaje", 
    "Inglés", "Programación / Informática", "Ingeniería de Software", 
    "Filosofía", "Artes", "Educación Física", "Otro"
  ];

  return (
    <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-12 items-start mt-4">
      
      {/* ========================================== */}
      {/* COLUMNA IZQUIERDA: TEXTO Y CARACTERÍSTICAS */}
      {/* ========================================== */}
      <div className="w-full md:w-5/12">
        <h2 className="text-5xl font-extrabold text-gray-900 dark:text-white mt-2 mb-6 leading-tight transition-colors">
          Transforma tu <br />Material de Estudio.
        </h2>
        
        <p className="text-gray-500 dark:text-gray-400 text-lg mb-10 leading-relaxed pr-4 transition-colors">
          Sube tus apuntes, libros de texto o lecturas en PDF. La IA elige fragmentos de todo el documento (o solo de las páginas o el tema que indiques) y genera preguntas con su retroalimentación y la página de donde salió cada una.
        </p>
        
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-marca-50/50 dark:bg-gray-800/50 p-3 rounded-2xl border border-marca-50/0 dark:border-gray-700/50 hover:border-marca-100 dark:hover:border-gray-600 transition-colors w-fit max-w-full pr-6">
             <div className="w-12 h-12 bg-marca-100 dark:bg-marca-900/40 text-marca-700 dark:text-marca-400 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
               <span className="material-symbols-outlined">check_circle</span>
             </div>
             <span className="font-bold text-gray-800 dark:text-gray-200">Preguntas de todo el documento</span>
          </div>
          
          <div className="flex items-center gap-4 bg-marca-50/50 dark:bg-gray-800/50 p-3 rounded-2xl border border-marca-50/0 dark:border-gray-700/50 hover:border-marca-100 dark:hover:border-gray-600 transition-colors w-fit max-w-full pr-6">
             <div className="w-12 h-12 bg-marca-100 dark:bg-marca-900/40 text-marca-700 dark:text-marca-400 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
               <span className="material-symbols-outlined">tune</span>
             </div>
             <span className="font-bold text-gray-800 dark:text-gray-200">Tres niveles de complejidad</span>
          </div>
          
          <div className="flex items-center gap-4 bg-marca-50/50 dark:bg-gray-800/50 p-3 rounded-2xl border border-marca-50/0 dark:border-gray-700/50 hover:border-marca-100 dark:hover:border-gray-600 transition-colors w-fit max-w-full pr-6">
             <div className="w-12 h-12 bg-marca-100 dark:bg-marca-900/40 text-marca-700 dark:text-marca-400 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
               <span className="material-symbols-outlined">menu_book</span>
             </div>
             <span className="font-bold text-gray-800 dark:text-gray-200">Retroalimentación con cita al documento</span>
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* COLUMNA DERECHA: FORMULARIO Y DRAG & DROP  */}
      {/* ========================================== */}
      <div className="w-full md:w-7/12">
        
        {sinCreditos && (
          <div className="mb-8 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-3xl p-6 flex items-start gap-4 shadow-sm transition-colors">
            <div className="bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 rounded-full w-12 h-12 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">timer</span>
            </div>
            <div>
              <h3 className="text-red-800 dark:text-red-300 font-bold text-lg">Has agotado tus créditos por hoy</h3>
              <p className="text-red-600 dark:text-red-400/80 mt-1 leading-relaxed">
                Para proteger los recursos del sistema, tienes un límite diario de generaciones. 
                Tus créditos se regenerarán a la <strong>medianoche (00:00 hrs)</strong>.
              </p>
            </div>
          </div>
        )}

        <div className={`space-y-8 ${sinCreditos ? 'opacity-50 pointer-events-none' : ''}`}>
          
          {/* FILA 1: Nombre y Materia */}
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="flex-1">
              <Etiqueta htmlFor="crear-nombre">Nombre del Examen</Etiqueta>
              <input 
                id="crear-nombre"
                type="text" 
                value={nombreExamen}
                onChange={(e) => setNombreExamen(e.target.value)}
                placeholder="Ej. Parcial 1: Historia Universal"
                className="w-full p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:border-marca-500 dark:focus:border-marca-500 focus:ring-2 focus:ring-marca-100 dark:focus:ring-marca-900/40 transition-all font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              />
            </div>
            <div className="flex-1">
              <Etiqueta htmlFor="crear-materia">Materia</Etiqueta>
              <select 
                id="crear-materia"
                value={materia}
                onChange={(e) => setMateria(e.target.value)}
                className="w-full p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:border-marca-500 dark:focus:border-marca-500 focus:ring-2 focus:ring-marca-100 dark:focus:ring-marca-900/40 transition-all font-medium text-gray-900 dark:text-white cursor-pointer"
              >
                <option value="">Selecciona una materia...</option>
                {listaMaterias.map((mat, i) => (
                  <option key={i} value={mat}>{mat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* FILA 2: Input Numérico de Preguntas */}
          <div>
            <Etiqueta htmlFor="crear-cantidad">Cantidad de preguntas a generar:</Etiqueta>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-4">
              <div className="flex items-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-48 sm:w-52 focus-within:ring-2 focus-within:ring-marca-500 dark:focus-within:ring-marca-500/50 focus-within:border-marca-500 transition-all shrink-0 overflow-hidden">
                <input 
                  id="crear-cantidad"
                  type="number" 
                  min="1" 
                  max="15" 
                  value={numPreguntas} 
                  onChange={(e) => setNumPreguntas(Number(e.target.value))} 
                  className="w-full p-3 rounded-l-xl border-none text-xl outline-none text-center font-extrabold text-gray-700 dark:text-white bg-transparent" 
                />
                <span className="px-4 text-gray-500 dark:text-gray-400 font-bold border-l border-gray-200 dark:border-gray-700 text-sm shrink-0 bg-gray-50 dark:bg-gray-700/50 py-4">preguntas</span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 m-0 leading-tight">
                Recomendado: 5 a 15 reactivos para mayor precisión.
              </p>
            </div>
          </div>

          {/* FILA 2.5: Nivel de complejidad */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Nivel de complejidad:</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Nivel de complejidad">
              {COMPLEJIDADES.map((nivel) => {
                const activo = complejidad === nivel.valor;
                return (
                  <button
                    key={nivel.valor}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    disabled={cargando}
                    onClick={() => setComplejidad(nivel.valor)}
                    className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer outline-none ${activo ? 'border-marca-500 bg-marca-50 dark:bg-marca-900/20' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'}`}
                  >
                    <div className={`flex items-center gap-2 font-bold ${activo ? 'text-marca-700 dark:text-marca-300' : 'text-gray-800 dark:text-gray-200'}`}>
                      <span className="material-symbols-outlined text-[20px]">{nivel.icono}</span> {nivel.nombre}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-snug">{nivel.descripcion}</p>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">Tu nivel predeterminado se cambia en Configuración → Preferencias IA.</p>
          </div>

          {/* FILA 2.6: Tipos de pregunta (4.2) */}
          {alternarTipo && (
            <fieldset>
              <Etiqueta como="legend">Tipos de pregunta:</Etiqueta>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TIPOS_PREGUNTA.map((tipo) => {
                  const activo = tipos.includes(tipo.valor);
                  return (
                    <label key={tipo.valor} className={`flex items-start gap-2 p-4 rounded-2xl border-2 transition-all cursor-pointer ${activo ? 'border-marca-500 bg-marca-50 dark:bg-marca-900/20' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'}`}>
                      <input type="checkbox" checked={activo} disabled={cargando || (activo && tipos.length === 1)} onChange={() => alternarTipo(tipo.valor)} className="mt-1 accent-marca-600" />
                      <span>
                        <span className={`flex items-center gap-1.5 font-bold ${activo ? 'text-marca-700 dark:text-marca-300' : 'text-gray-800 dark:text-gray-200'}`}>
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{tipo.icono}</span> {tipo.texto}
                        </span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1 leading-snug">{tipo.detalle}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">Si eliges varios, la IA los reparte. Las respuestas cortas se califican con IA al entregar; puedes corregir la calificación.</p>
            </fieldset>
          )}

          {/* FILA 3: Drag & Drop PDF */}
          <div className={`w-full border-2 border-dashed rounded-[2rem] p-10 text-center transition-all relative shadow-sm flex flex-col items-center justify-center min-h-[280px] ${archivo ? 'bg-marca-50/40 dark:bg-marca-900/10 border-marca-400 dark:border-marca-600' : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 hover:border-marca-400 dark:hover:border-gray-500 hover:bg-marca-50/50 dark:hover:bg-gray-700/50 group'}`}>
            
            {archivo ? (
              <div className="flex flex-col items-center justify-center z-20 w-full">
                <div className="w-20 h-20 bg-white dark:bg-gray-700 rounded-full flex items-center justify-center mb-4 shadow-sm border border-marca-100 dark:border-gray-600">
                  <span className="material-symbols-outlined text-5xl text-marca-600 dark:text-marca-400">picture_as_pdf</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 truncate max-w-[280px]">{archivo.name}</h3>
                
                <div className="flex flex-wrap justify-center gap-2 mb-4">
                  <Insignia color="azul">{(archivo.size / (1024 * 1024)).toFixed(2)} MB</Insignia>
                  {documento && (
                    <Insignia color="azul">{documento.paginas_totales} página{documento.paginas_totales === 1 ? '' : 's'}</Insignia>
                  )}
                </div>

                {/* Fase 3: el documento se lee al elegirlo */}
                <div className="mb-6 text-sm max-w-md" aria-live="polite">
                  {analizandoDocumento && (
                    <p className="flex items-center justify-center gap-2 text-gray-600 dark:text-gray-300 m-0">
                      <span className="material-symbols-outlined animate-spin text-[18px]" aria-hidden="true">progress_activity</span>
                      {paginasEnAnalisis > 1
                        ? `Leyendo las ${paginasEnAnalisis} páginas del documento y buscando sus capítulos...`
                        : 'Leyendo el documento y buscando sus capítulos...'}
                    </p>
                  )}
                  {documento && !analizandoDocumento && (
                    <p className="text-gray-600 dark:text-gray-300 m-0">
                      {capitulos.length
                        ? `Encontramos ${capitulos.length} capítulo${capitulos.length === 1 ? '' : 's'}: puedes elegir cuáles evaluar abajo.`
                        : 'No encontramos capítulos: puedes indicar las páginas a evaluar abajo.'}
                    </p>
                  )}
                  {pareceEscaneado(documento) && (
                    <p className="text-amber-700 dark:text-amber-400 font-bold mt-2 m-0">
                      {documento.paginas_sin_texto} de {documento.paginas_totales} páginas no tienen texto (¿es un escaneo?). Las preguntas solo pueden salir de las páginas con texto.
                    </p>
                  )}
                  {errorAnalisis && !analizandoDocumento && (
                    <p className="text-amber-700 dark:text-amber-400 m-0">
                      {errorAnalisis.puedeGenerar
                        ? `No se pudo analizar el documento: ${errorAnalisis.mensaje} Puedes generar igual con el PDF completo o un rango de páginas.`
                        : errorAnalisis.mensaje}
                    </p>
                  )}
                </div>

                <Boton variante="textoPeligro" icono="delete" onClick={() => setArchivo(null)}>
                  Quitar archivo
                </Boton>
              </div>
            ) : (
              <>
                <span className="material-symbols-outlined text-7xl text-gray-400 dark:text-gray-500 group-hover:text-marca-500 dark:group-hover:text-gray-300 transition-colors mb-5">
                  cloud_upload
                </span>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Sube tu PDF aquí</h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6 m-0">o haz clic para explorar tus archivos</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-5 m-0 font-bold uppercase tracking-widest">Máx. 25MB</p>

                <input 
                  type="file" 
                  accept=".pdf" 
                  disabled={cargando}
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      setArchivo(e.target.files[0]);
                      e.target.value = null; 
                    }
                  }} 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                />
                
                <label className="mt-6 py-3 px-8 bg-gray-100 dark:bg-gray-700 group-hover:bg-marca-600 dark:group-hover:bg-gray-600 text-gray-700 dark:text-gray-200 group-hover:text-white font-bold rounded-full transition-colors shadow-sm text-sm z-20 relative pointer-events-none">
                  Seleccionar archivo
                </label>
              </>
            )}
          </div>

          {/* FILA 3.5: Capítulos (documentos largos, fase 3) */}
          {alternarCapitulo && capitulos.length > 0 && (
            <fieldset>
              <Etiqueta como="legend">Capítulos a evaluar (opcional):</Etiqueta>
              <div className="max-h-72 overflow-y-auto rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
                {capitulos.map((capitulo) => {
                  const activo = capitulosElegidos.includes(capitulo.indice);
                  return (
                    <label key={capitulo.indice} className={`flex items-start gap-3 py-3 pr-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 ${capitulo.nivel > 1 ? 'pl-10' : 'pl-4'} ${activo ? 'bg-marca-50/60 dark:bg-marca-900/20' : ''}`}>
                      <input type="checkbox" checked={activo} disabled={cargando} onChange={() => alternarCapitulo(capitulo.indice)} className="mt-1 accent-marca-600" />
                      <span className="flex-1 min-w-0">
                        <span className={`block text-gray-800 dark:text-gray-200 ${capitulo.nivel > 1 ? 'text-sm' : 'font-bold'}`}>{capitulo.titulo}</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">{textoPaginasCapitulo(capitulo)}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                {documento.origen_capitulos === 'ia'
                  ? 'El PDF no trae índice de capítulos: la IA los detectó a partir de los títulos de cada página. Revisa que las páginas sean correctas o usa el rango de páginas.'
                  : 'Capítulos tomados del índice del PDF.'}
                {' '}Sin marcar ninguno se usa todo el documento (o el rango de páginas).
              </p>
              {porCapitulos && (
                <Boton variante="texto" tamano="sm" icono="close" onClick={limpiarCapitulos} disabled={cargando} className="mt-1">
                  Quitar selección ({capitulosElegidos.length})
                </Boton>
              )}
            </fieldset>
          )}

          {/* FILA 4: Rango de páginas (documentos largos, fase 1) */}
          {setPaginaInicio && (
            <fieldset disabled={porCapitulos} className={porCapitulos ? 'opacity-50' : ''}>
              <Etiqueta como="legend">Páginas a evaluar (opcional):</Etiqueta>
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="crear-pagina-inicio" className="text-sm text-gray-600 dark:text-gray-300">Desde la página</label>
                <input
                  id="crear-pagina-inicio"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  placeholder="1"
                  value={paginaInicio}
                  disabled={cargando}
                  onChange={(e) => setPaginaInicio(e.target.value)}
                  aria-invalid={Boolean(errorRango)}
                  aria-describedby="crear-paginas-ayuda"
                  className={estiloPagina}
                />
                <label htmlFor="crear-pagina-fin" className="text-sm text-gray-600 dark:text-gray-300">hasta la</label>
                <input
                  id="crear-pagina-fin"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  placeholder="final"
                  value={paginaFin}
                  disabled={cargando}
                  onChange={(e) => setPaginaFin(e.target.value)}
                  aria-invalid={Boolean(errorRango)}
                  aria-describedby="crear-paginas-ayuda"
                  className={estiloPagina}
                />
              </div>
              <p id="crear-paginas-ayuda" className={`text-xs mt-2 ${errorRango ? 'text-red-600 dark:text-red-400 font-bold' : 'text-gray-400 dark:text-gray-500'}`} role={errorRango ? 'alert' : undefined}>
                {porCapitulos
                  ? 'Con capítulos marcados no se usa el rango de páginas.'
                  : errorRango || `Útil con libros o apuntes largos: indica las páginas del capítulo o tema (las del visor de PDF, no las impresas en el libro). Vacío = todo el documento${documento ? ` (${documento.paginas_totales} páginas)` : ''}.`}
              </p>
            </fieldset>
          )}

          {/* FILA 5: Tema o enfoque (documentos largos, fase 2) */}
          {setTema && (
            <div>
              <Etiqueta htmlFor="crear-tema">Tema o enfoque (opcional):</Etiqueta>
              <input
                id="crear-tema"
                type="text"
                maxLength={200}
                value={tema}
                disabled={cargando}
                onChange={(e) => setTema(e.target.value)}
                placeholder="Ej. fotosíntesis, fase luminosa"
                aria-describedby="crear-tema-ayuda"
                className="w-full p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:border-marca-500 dark:focus:border-marca-500 focus:ring-2 focus:ring-marca-100 dark:focus:ring-marca-900/40 transition-all font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              />
              <p id="crear-tema-ayuda" className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                La IA busca en el documento los fragmentos que hablan de ese tema y hace las preguntas solo sobre ellos. Si el tema no aparece, te avisa en lugar de inventar. Con un libro completo, combínalo con un capítulo o un rango de páginas.
              </p>
            </div>
          )}

          <Boton
            tamano="lg"
            anchoCompleto
            icono="auto_awesome"
            onClick={generarCuestionario}
            disabled={sinCreditos || !archivo || !nombreExamen.trim() || !materia || Boolean(errorRango) || analizandoDocumento || errorAnalisis?.puedeGenerar === false}
            cargando={cargando}
            textoCargando="Analizando estructura..."
            destacado
            className="py-5 mt-2"
          >
            Generar Examen
          </Boton>
        </div>
      </div>
    </div>
  );
}

export default VistaCrearExamen;