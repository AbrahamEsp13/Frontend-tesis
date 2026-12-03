import React from 'react';
import { motion } from 'framer-motion';

const aparecer = (retraso) => ({
    initial: { opacity: 0, y: 30 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { delay: retraso },
});

const Features = () => {
    return (
        // Fondo gris suave para separarlo del Hero blanco
        <section id="features" className="bg-gray-50 py-24 px-6">
            <div className="max-w-7xl mx-auto">

                {/* Cabecera de la sección */}
                <div className="text-center max-w-2xl mx-auto mb-16">
                    <motion.h2 {...aparecer(0)} className="text-4xl font-extrabold text-gray-900 mb-4">
                        Más que una calificación.
                    </motion.h2>
                    <motion.p {...aparecer(0.1)} className="text-lg text-gray-600">
                        QuizAI recuerda de qué parte de tu documento salió cada pregunta y cómo la respondió cada
                        estudiante. Con eso dice qué repasar, no solo cuántos aciertos hubo.
                    </motion.p>
                </div>

                {/* Cuadrícula asimétrica */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* Tarjeta grande: cita al documento */}
                    <motion.div
                        {...aparecer(0.2)}
                        className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 lg:col-span-2 flex flex-col justify-between"
                    >
                        <div>
                            <div className="bg-marca-100 w-12 h-12 rounded-xl flex items-center justify-center mb-6">
                                <span className="material-symbols-outlined text-marca-600" aria-hidden="true">menu_book</span>
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-3">Retroalimentación con cita al documento</h3>
                            <p className="text-gray-600 mb-8 max-w-lg leading-relaxed">
                                Cada pregunta guarda el fragmento del PDF del que salió. Al entregar, quien falló ve la
                                explicación y el párrafo de su material, con la página, para repasar justo eso.
                            </p>
                        </div>

                        {/* Ilustración: así se ve en la revisión del estudiante */}
                        <div className="bg-gray-100 rounded-2xl p-5 mt-auto" aria-hidden="true">
                            <div className="bg-white rounded-xl border border-red-200 p-4 mb-3 flex items-center gap-3">
                                <span className="w-4 h-4 rounded-full bg-red-500 shrink-0"></span>
                                <span className="h-2.5 rounded-full bg-gray-200 w-2/3"></span>
                            </div>
                            <div className="bg-marca-50 border-l-4 border-marca-500 rounded-r-xl p-4">
                                <p className="text-xs font-bold text-marca-700 mb-2">En tu material (pág. 12)</p>
                                <div className="space-y-2">
                                    <span className="block h-2 rounded-full bg-marca-200 w-full"></span>
                                    <span className="block h-2 rounded-full bg-marca-200 w-11/12"></span>
                                    <span className="block h-2 rounded-full bg-marca-200 w-3/5"></span>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Columna derecha: dos tarjetas apiladas */}
                    <div className="flex flex-col gap-8 lg:col-span-1">

                        <motion.div {...aparecer(0.3)} className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex-1">
                            <div className="bg-amber-100 w-12 h-12 rounded-xl flex items-center justify-center mb-6">
                                <span className="material-symbols-outlined text-amber-600" aria-hidden="true">help</span>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-3">¿Seguro o adivinando?</h3>
                            <p className="text-gray-600 text-sm leading-relaxed">
                                Junto a cada respuesta, el estudiante puede indicar qué tan seguro está. Un error con
                                seguridad señala un concepto mal aprendido; un error adivinando, falta de estudio.
                            </p>
                        </motion.div>

                        <motion.div {...aparecer(0.4)} className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex-1">
                            <div className="bg-gray-100 w-12 h-12 rounded-xl flex items-center justify-center mb-6">
                                <span className="material-symbols-outlined text-gray-600" aria-hidden="true">troubleshoot</span>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-3">Preguntas que conviene revisar</h3>
                            <p className="text-gray-600 text-sm leading-relaxed">
                                Los resultados marcan las preguntas que fallan más los mejores estudiantes, las opciones
                                que nadie elige y las que el grupo reportó, con un enlace para corregirlas.
                            </p>
                        </motion.div>

                    </div>
                </div>
            </div>
        </section>
    );
};

export default Features;
