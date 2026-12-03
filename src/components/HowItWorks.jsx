import React from 'react';
import { motion } from 'framer-motion';

const PASOS = [
    {
        titulo: 'Sube tu PDF',
        texto: 'QuizAI elige fragmentos de todo el documento, no solo del principio, para que las preguntas cubran el material completo.',
    },
    {
        titulo: 'Revisa y publica',
        texto: 'Eliges el nivel de complejidad (básico, equilibrado o avanzado). Cada pregunta trae su clave validada y su retroalimentación; puedes editarlas y publicarlas a tus clases en un paso.',
    },
    {
        titulo: 'Tus estudiantes responden y repasan',
        texto: 'La calificación se hace en el servidor. Al entregar, cada estudiante ve qué falló, por qué y en qué página de su material está, y puede generar una práctica con preguntas nuevas sobre esos temas; tú ves el desempeño por pregunta.',
    },
];

// Datos de ejemplo para ilustrar la pantalla de resultados del docente.
const EJEMPLO = [
    { etiqueta: 'Pregunta 1', aciertos: 88 },
    { etiqueta: 'Pregunta 2', aciertos: 41, alerta: true },
    { etiqueta: 'Pregunta 3', aciertos: 92 },
];

const HowItWorks = ({ onComenzar }) => {
    return (
        <section id="how-it-works" className="bg-white py-24 px-6 scroll-mt-16">
            <div className="max-w-7xl mx-auto">

                {/* PARTE SUPERIOR: pasos */}
                <div className="flex flex-col lg:flex-row gap-16 items-center mb-32">

                    <div className="w-full lg:w-1/2">
                        <motion.h2
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            className="text-4xl font-extrabold text-gray-900 mb-12 leading-tight"
                        >
                            Cómo funciona
                        </motion.h2>

                        <ol className="space-y-8">
                            {PASOS.map((paso, i) => (
                                <motion.li
                                    key={paso.titulo}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: 0.1 * (i + 1) }}
                                    className="flex gap-6"
                                >
                                    <span className="text-2xl font-bold text-marca-600" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900 mb-2">{paso.titulo}</h3>
                                        <p className="text-gray-600 leading-relaxed">{paso.texto}</p>
                                    </div>
                                </motion.li>
                            ))}
                        </ol>
                    </div>

                    {/* Tarjeta de ejemplo: resultados del docente */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="w-full lg:w-1/2"
                    >
                        <div className="bg-white rounded-2xl p-8 shadow-2xl border border-gray-100">
                            <div className="flex justify-between items-center mb-8">
                                <h4 className="font-bold text-gray-900 text-sm">Desempeño por pregunta</h4>
                                <span className="text-xs font-bold text-gray-400 tracking-wider uppercase">Ejemplo</span>
                            </div>

                            <div className="space-y-6 mb-8">
                                {EJEMPLO.map((item) => (
                                    <div key={item.etiqueta}>
                                        <div className="flex justify-between text-sm mb-2">
                                            <span className="text-gray-600">{item.etiqueta}</span>
                                            <span className="font-bold text-gray-900">{item.aciertos}% de aciertos</span>
                                        </div>
                                        <div className="w-full bg-marca-100 rounded-full h-2.5 overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                whileInView={{ width: `${item.aciertos}%` }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 1.5, delay: 0.5, ease: 'easeOut' }}
                                                className={`${item.alerta ? 'bg-red-500' : 'bg-marca-600'} h-2.5 rounded-full`}
                                            ></motion.div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="bg-red-50 border-l-4 border-red-500 rounded-r-lg p-4">
                                <p className="text-sm text-red-800">
                                    <span className="font-bold">Pregunta 2:</span> 5 errores con seguridad. Tu grupo cree
                                    dominar esto y no lo domina.
                                </p>
                            </div>
                        </div>
                    </motion.div>

                </div>

                {/* PARTE INFERIOR: llamada a la acción */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="bg-gradient-to-br from-marca-600 to-marca-700 rounded-3xl p-12 md:p-20 text-center shadow-2xl shadow-marca-600/20"
                >
                    <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-6">
                        ¿Listo para tu primera evaluación?
                    </h2>
                    <p className="text-marca-100 text-lg md:text-xl max-w-2xl mx-auto mb-10">
                        Crea tu cuenta como docente o estudiante. Solo necesitas un PDF para empezar.
                    </p>
                    <button onClick={onComenzar} className="bg-white text-marca-600 font-bold py-4 px-8 rounded-lg hover:bg-marca-50 transition-colors shadow-lg cursor-pointer">
                        Crear mi cuenta
                    </button>
                </motion.div>

            </div>
        </section>
    );
};

export default HowItWorks;
