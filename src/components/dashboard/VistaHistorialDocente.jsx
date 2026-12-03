import React, { useState } from 'react';
import { buscarComplejidad } from '../../utils/complejidad';
import { resumenConfiguracion } from '../../utils/configuracion';
import { textoCopias } from '../../utils/comunidad';
import DialogoConfiguracion from './DialogoConfiguracion';
import DialogoImprimir from './DialogoImprimir';
import DialogoCompartir from './DialogoCompartir';
import Boton from '../ui/Boton';
import Tarjeta from '../ui/Tarjeta';
import Insignia from '../ui/Insignia';

function VistaHistorialDocente({
  listaHistorial,
  cargandoHistorial,
  setVista,
  iniciarExamen,
  despublicarCuestionario,
  abrirModalPublicar,
  eliminarExamen,
  compartirEnComunidad, // (id, datos, yaCompartido) => Promise<boolean>
  retirarDeComunidad,   // (id) => Promise<boolean>
  verResultados,
  notificar,
  alConfigurar, // recarga el historial tras guardar la configuración
}) {
  const [configurando, setConfigurando] = useState(null); // examen cuyo diálogo de configuración está abierto
  const [imprimiendo, setImprimiendo] = useState(null); // examen cuyo diálogo de impresión está abierto
  const [compartiendo, setCompartiendo] = useState(null); // examen cuyo diálogo de la Comunidad está abierto

  return (
    <div>
      {imprimiendo && <DialogoImprimir examen={imprimiendo} cerrar={() => setImprimiendo(null)} />}
      {compartiendo && (
        <DialogoCompartir
          examen={compartiendo}
          cerrar={() => setCompartiendo(null)}
          compartir={(datos) => compartirEnComunidad(compartiendo.id, datos, !!compartiendo.compartido_comunidad)}
          retirar={() => retirarDeComunidad(compartiendo.id)}
        />
      )}
      {configurando && (
        <DialogoConfiguracion examen={configurando} cerrar={() => setConfigurando(null)} alGuardar={alConfigurar} notificar={notificar} />
      )}
      {/* CABECERA PRINCIPAL */}
      <Tarjeta className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">Historial de Exámenes</h2>
          <p className="text-gray-500 dark:text-gray-400">Administra tus evaluaciones, edítalas y publícalas a tus estudiantes.</p>
        </div>
        <Boton tamano="lg" icono="add" onClick={() => setVista('nuevo')} className="shadow-lg shadow-marca-500/30">
          Crear Nuevo
        </Boton>
      </Tarjeta>

      {/* ESTADO DE CARGA */}
      {cargandoHistorial ? (
        <Tarjeta relleno="ninguno" className="flex flex-col items-center gap-4 text-gray-500 dark:text-gray-400 font-bold p-20 justify-center">
          <span className="material-symbols-outlined animate-spin text-5xl">sync</span> Cargando tus documentos...
        </Tarjeta>
      ) : listaHistorial.map((registro) => (
        
        <div key={registro.id} className={`bg-white dark:bg-gray-800 border ${registro.publicado ? 'border-green-100 dark:border-green-900/30 border-l-4 border-l-green-500' : 'border-yellow-100 dark:border-yellow-900/30 border-l-4 border-l-yellow-400'} p-7 rounded-2xl mb-5 shadow-sm hover:shadow-md transition-all`}>
          <div className="flex justify-between items-start mb-2 gap-4">
            
            <h3 className="m-0 text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-marca-500 dark:text-marca-400">quiz</span> {registro.nombre_examen || "Examen sin título"}
            </h3>
            
            <Insignia color={registro.publicado ? 'verde' : 'amarillo'} icono={registro.publicado ? 'check_circle' : 'edit_document'}>
              {registro.publicado ? 'Publicado' : 'Borrador'}
            </Insignia>
          </div>
          
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-6 flex flex-wrap items-center gap-4">
            <Insignia forma="etiqueta" icono="category">
              {registro.materia || 'Materia General'}
            </Insignia>
            {buscarComplejidad(registro.complejidad) && (
              <Insignia forma="etiqueta" icono={buscarComplejidad(registro.complejidad).icono} title={buscarComplejidad(registro.complejidad).descripcion}>
                {buscarComplejidad(registro.complejidad).nombre}
              </Insignia>
            )}
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">calendar_today</span> {new Date(registro.fecha_creacion).toLocaleDateString()}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-gray-400 dark:text-gray-500">picture_as_pdf</span> Archivo base: {registro.nombre_documento}
            </span>
            {resumenConfiguracion(registro).map((chip) => (
              <Insignia key={chip.texto} color="azul" forma="etiqueta" icono={chip.icono}>
                {chip.texto}
              </Insignia>
            ))}
          </div>

          <div className="flex gap-3.5 flex-wrap items-center bg-gray-50/50 dark:bg-gray-900/50 p-3.5 rounded-xl border border-gray-100 dark:border-gray-700">
            <Boton variante="secundario" icono="visibility" onClick={() => iniciarExamen(registro)}>
              Vista Previa
            </Boton>
            <Boton variante="secundario" icono="print" onClick={() => setImprimiendo(registro)}>
              Imprimir / Exportar
            </Boton>
            <Boton variante="secundario" icono="monitoring" onClick={() => verResultados(registro.id)}>
              Resultados
            </Boton>
            <Boton variante="secundario" icono="tune" onClick={() => setConfigurando(registro)} title="Fecha límite, tiempo, intentos y respuestas">
              Configurar
            </Boton>
            
            <div className="flex-1"></div> 

            {registro.compartido_comunidad ? (
              <button onClick={() => setCompartiendo(registro)} className="flex items-center gap-2 py-2.5 px-4.5 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800/50 hover:bg-purple-100 dark:hover:bg-purple-900/40 rounded-lg cursor-pointer font-bold transition-colors text-sm outline-none focus-visible:ring-2 focus-visible:ring-purple-400" title="Editar los datos o retirarlo de la Comunidad">
                <span className="material-symbols-outlined text-[19px]">public</span> En Comunidad
                {registro.veces_clonado > 0 && <span className="font-medium">· {textoCopias(registro.veces_clonado)}</span>}
              </button>
            ) : (
              <Boton variante="contornoIa" icono="share" onClick={() => setCompartiendo(registro)}>
                Compartir a Comunidad
              </Boton>
            )}

            {registro.publicado ? (
              <button onClick={() => despublicarCuestionario(registro.id)} className="flex items-center gap-2.5 py-2.5 px-5 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/50 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-lg cursor-pointer font-bold transition-colors text-sm outline-none">
                <span className="material-symbols-outlined text-[19px]">visibility_off</span> Ocultar a Alumnos
              </button>
            ) : (
              <Boton icono="rocket_launch" onClick={() => abrirModalPublicar(registro.id)}>
                Publicar a Alumnos
              </Boton>
            )}
            
            <Boton variante="sutilPeligro" icono="delete" onClick={() => eliminarExamen(registro.id)} title="Eliminar" aria-label="Eliminar" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default VistaHistorialDocente;