import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import Modal from '../ui/Modal';
import Boton from '../ui/Boton';
import { enlaceUnirse } from '../../utils/unirse';

const MARGEN = 4; // zona en blanco alrededor que piden los lectores de QR (en módulos)

/** Matriz del QR (true = módulo oscuro) para el enlace de la clase. */
function matrizQR(texto) {
  const { modules } = QRCode.create(texto, { errorCorrectionLevel: 'M' });
  return { tamano: modules.size, oscuro: (fila, col) => !!modules.get(fila, col) };
}

/** Todos los módulos oscuros como un solo trazo SVG (un cuadro de 1x1 por módulo). */
function trazoQR({ tamano, oscuro }) {
  let d = '';
  for (let fila = 0; fila < tamano; fila++) {
    for (let col = 0; col < tamano; col++) {
      if (oscuro(fila, col)) d += `M${col + MARGEN} ${fila + MARGEN}h1v1h-1z`;
    }
  }
  return d;
}

/** PNG del QR con el nombre de la clase y el código debajo, para mandarlo por chat o imprimirlo. */
function descargarPNG(matriz, clase) {
  const escala = 12;
  const lado = (matriz.tamano + MARGEN * 2) * escala;
  const pie = 110;
  const lienzo = document.createElement('canvas');
  lienzo.width = lado;
  lienzo.height = lado + pie;
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.fillStyle = '#000000';
  for (let fila = 0; fila < matriz.tamano; fila++) {
    for (let col = 0; col < matriz.tamano; col++) {
      if (matriz.oscuro(fila, col)) ctx.fillRect((col + MARGEN) * escala, (fila + MARGEN) * escala, escala, escala);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(clase.nombre.slice(0, 40), lado / 2, lado + 20, lado - 40);
  ctx.font = 'bold 44px ui-monospace, monospace';
  ctx.fillText(clase.codigo.split('').join(' '), lado / 2, lado + 80);

  const enlace = document.createElement('a');
  enlace.href = lienzo.toDataURL('image/png');
  enlace.download = `QR clase ${clase.nombre}.png`.replace(/[\\/:*?"<>|]+/g, '');
  enlace.click();
}

/**
 * 6.9 QR de la clase: el estudiante lo escanea con la cámara del celular, abre
 * /app/unirse/CODIGO y confirma. Se puede proyectar en pantalla completa.
 */
function DialogoQRClase({ abierto, clase, cerrar, notificar }) {
  const idTitulo = useId();
  const contenedor = useRef(null);
  const [completa, setCompleta] = useState(false);
  const enlace = clase ? enlaceUnirse(clase.codigo) : '';
  const matriz = useMemo(() => (enlace ? matrizQR(enlace) : null), [enlace]);

  // Escape cierra (en pantalla completa, el navegador primero sale de ella)
  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (e) => { if (e.key === 'Escape' && !document.fullscreenElement) cerrar(); };
    const alCambiarPantalla = () => setCompleta(!!document.fullscreenElement);
    window.addEventListener('keydown', alTeclear);
    document.addEventListener('fullscreenchange', alCambiarPantalla);
    return () => {
      window.removeEventListener('keydown', alTeclear);
      document.removeEventListener('fullscreenchange', alCambiarPantalla);
    };
  }, [abierto, cerrar]);

  if (!abierto || !clase || !matriz) return null;
  const ladoTotal = matriz.tamano + MARGEN * 2;

  const copiarEnlace = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      notificar('Enlace copiado', 'Quien lo abra con su cuenta de estudiante podrá unirse a la clase.', 'exito');
    } catch {
      notificar('Enlace de la clase', enlace, 'exito');
    }
  };

  const alternarPantallaCompleta = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else contenedor.current?.requestFullscreen?.().catch(() => {});
  };

  const puedePantallaCompleta = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;

  return (
    <Modal abierto ancho="md" className="rounded-3xl p-6 sm:p-8 text-center" aria-labelledby={idTitulo}>
      <div
        ref={contenedor}
        className={completa ? 'w-full h-full flex flex-col items-center justify-center gap-6 bg-white p-8' : ''}
      >
        <h3 id={idTitulo} className={completa ? 'text-5xl font-extrabold text-gray-900' : 'text-xl font-bold text-gray-900 dark:text-white'}>
          {completa ? clase.nombre : 'Únete con el QR'}
        </h3>
        {!completa && (
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
            Pide a tus estudiantes que lo escaneen con la cámara del celular. Al abrirlo inician sesión (o crean su cuenta) y confirman que se unen a <strong>{clase.nombre}</strong>.
          </p>
        )}

        <div className={`mx-auto bg-white rounded-2xl ${completa ? 'w-[min(70vh,80vw)]' : 'mt-5 w-full max-w-[18rem] p-1 border border-gray-200'}`}>
          <svg
            viewBox={`0 0 ${ladoTotal} ${ladoTotal}`}
            className="w-full h-auto block"
            shapeRendering="crispEdges"
            role="img"
            aria-label={`Código QR para unirse a ${clase.nombre}`}
          >
            <rect width={ladoTotal} height={ladoTotal} fill="#ffffff" />
            <path d={trazoQR(matriz)} fill="#000000" />
          </svg>
        </div>

        <div className={completa ? 'text-gray-900' : 'mt-4'}>
          <div className={`text-xs font-bold uppercase tracking-wider ${completa ? 'text-gray-500 text-lg' : 'text-marca-700 dark:text-marca-300'}`}>
            o escribe el código
          </div>
          <div className={`font-black font-mono tracking-[0.3em] ${completa ? 'text-6xl' : 'text-3xl text-marca-800 dark:text-marca-200'}`}>
            {clase.codigo}
          </div>
        </div>

        {completa ? (
          <Boton variante="secundario" icono="fullscreen_exit" onClick={alternarPantallaCompleta}>Salir de pantalla completa</Boton>
        ) : (
          <>
            <p className="mt-3 text-xs text-gray-400 dark:text-gray-500 break-all">{enlace}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {puedePantallaCompleta && (
                <Boton variante="secundario" tamano="sm" icono="fullscreen" onClick={alternarPantallaCompleta}>Proyectar</Boton>
              )}
              <Boton variante="secundario" tamano="sm" icono="link" onClick={copiarEnlace}>Copiar enlace</Boton>
              <Boton variante="secundario" tamano="sm" icono="download" onClick={() => descargarPNG(matriz, clase)}>Descargar imagen</Boton>
            </div>
            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Si generas un código nuevo, este QR deja de funcionar.
            </p>
            <Boton className="mt-5 w-full" onClick={cerrar}>Cerrar</Boton>
          </>
        )}
      </div>
    </Modal>
  );
}

export default DialogoQRClase;
