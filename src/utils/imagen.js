const MAX_CARACTERES = 400_000; // = formatos.MAX_LOGO en el backend

const cargar = (archivo) => new Promise((resolver, rechazar) => {
  const url = URL.createObjectURL(archivo);
  const imagen = new Image();
  imagen.onload = () => { URL.revokeObjectURL(url); resolver(imagen); };
  imagen.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('No se pudo leer la imagen.')); };
  imagen.src = url;
});

/**
 * Reduce un logo a `lado` px como máximo y lo devuelve como data URL.
 * PNG y WEBP salen en PNG (conservan la transparencia); JPG sale en JPG. Si aún pesa demasiado,
 * se reduce más. Lanza Error con un mensaje para el usuario si el archivo no sirve.
 */
export async function reducirLogo(archivo, lado = 600) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(archivo.type)) {
    throw new Error('El logo debe ser una imagen PNG, JPG o WEBP.');
  }
  const imagen = await cargar(archivo);
  const tipo = archivo.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  for (let maximo = lado; maximo >= 150; maximo = Math.round(maximo * 0.7)) {
    const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.max(1, Math.round(imagen.width * escala));
    lienzo.height = Math.max(1, Math.round(imagen.height * escala));
    lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    const resultado = lienzo.toDataURL(tipo, 0.85);
    if (resultado.length <= MAX_CARACTERES) return resultado;
  }
  throw new Error('El logo es demasiado pesado. Prueba con una imagen más sencilla o en JPG.');
}

/**
 * Reduce una foto del celular antes de subirla (lado mayor `lado` px, JPG). El navegador ya aplica la
 * orientación EXIF al dibujarla. Si no se puede procesar, se devuelve el archivo original.
 */
export async function reducirFoto(archivo, lado = 2000) {
  try {
    const imagen = await cargar(archivo);
    const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise((resolver) => lienzo.toBlob(resolver, 'image/jpeg', 0.9));
    return blob ? new File([blob], 'hoja.jpg', { type: 'image/jpeg' }) : archivo;
  } catch {
    return archivo;
  }
}
