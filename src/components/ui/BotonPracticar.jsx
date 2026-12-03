import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { crearPractica, cupoPracticas } from '../../api/practicas';
import { rutaPractica } from '../../rutas';
import Boton from './Boton';

/**
 * "Practicar lo que fallé" (2.3): genera una práctica con los errores del intento y la abre.
 * Muestra cuántas prácticas le quedan hoy al estudiante. Generarla tarda unos segundos (IA).
 */
function BotonPracticar({ intentoId, className = '' }) {
  const navigate = useNavigate();
  const [cupo, setCupo] = useState(null); // { restantes, limite } o null mientras carga
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let vigente = true;
    cupoPracticas()
      .then((datos) => { if (vigente) setCupo(datos); })
      .catch(() => { /* sin el cupo el botón sigue funcionando; el backend aplica el límite */ });
    return () => { vigente = false; };
  }, []);

  const agotado = cupo?.restantes === 0;

  const practicar = async () => {
    setGenerando(true);
    setError(null);
    try {
      const { practica } = await crearPractica(intentoId);
      navigate(rutaPractica(practica.id));
    } catch (err) {
      setError(err.message);
      setGenerando(false);
    }
  };

  return (
    <div className={className}>
      <Boton variante="ia" icono="model_training" onClick={practicar} disabled={agotado} cargando={generando} textoCargando="Preparando tu práctica...">
        Practicar lo que fallé
      </Boton>
      <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
        {error
          ? <span className="text-red-600 dark:text-red-400 font-bold">{error}</span>
          : agotado
            ? `Ya hiciste tus ${cupo.limite} prácticas de hoy. Mañana podrás generar más.`
            : `Preguntas nuevas sobre lo que fallaste, sin calificación${cupo ? `. Te quedan ${cupo.restantes} de ${cupo.limite} hoy` : ''}.`}
      </p>
    </div>
  );
}

export default BotonPracticar;
