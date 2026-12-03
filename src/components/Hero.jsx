import React from 'react';
import { motion } from 'framer-motion';
import heroImage from '../assets/hero.png';

const Hero = ({ onComenzar }) => {
    return (
        <section className="max-w-7xl mx-auto px-6 py-16 md:py-24 flex flex-col md:flex-row items-center gap-12 overflow-hidden">

            {/* Columna Izquierda: Animamos desde abajo (y: 30) hacia su posición original (y: 0) */}
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="w-full md:w-1/2 flex flex-col items-start"
            >
                <span className="bg-marca-100 text-marca-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide mb-6">
                    Evaluaciones hechas con tu material
                </span>

                <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 leading-tight mb-6 tracking-tight">
                    Convierte tus PDF en evaluaciones que enseñan.
                </h1>

                <p className="text-lg text-gray-600 mb-8 max-w-lg leading-relaxed">
                    Sube tu material y QuizAI genera preguntas de opción múltiple con su retroalimentación.
                    Cuando un estudiante falla, ve el párrafo exacto del documento donde está la respuesta.
                </p>

                <div className="flex flex-wrap items-center gap-6">
                    <button onClick={onComenzar} className="bg-marca-600 hover:bg-marca-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-sm cursor-pointer">
                        Comienza gratis
                    </button>

                    <a href="#how-it-works" className="text-marca-600 font-semibold hover:text-marca-800 transition-colors flex items-center gap-2 cursor-pointer">
                        Mira cómo funciona
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                    </a>
                </div>
            </motion.div>

            {/* Columna Derecha: Imagen. Animamos desde la derecha (x: 50) y le ponemos un retraso (delay: 0.2) */}
            <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                className="w-full md:w-1/2"
            >
                <div className="bg-white p-2 rounded-2xl shadow-xl border border-gray-100">
                    <img
                        src={heroImage}
                        alt="Interfaz de QuizAI"
                        className="w-full h-auto rounded-xl object-cover"
                    />
                </div>
            </motion.div>

        </section>
    );
};

export default Hero;