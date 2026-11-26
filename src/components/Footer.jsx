import React from 'react';

const Footer = () => {
    // Año actual, para no tener que cambiarlo a mano
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-gray-200 py-16 px-6">
            <div className="max-w-7xl mx-auto">

                {/* PARTE SUPERIOR: logo y enlaces */}
                <div className="flex flex-col md:flex-row justify-between gap-12 mb-16">

                    <div className="max-w-sm">
                        <span className="text-blue-600 font-bold text-xl block mb-4">
                            QuizAI
                        </span>
                        <p className="text-gray-500 text-sm leading-relaxed">
                            Evaluaciones generadas a partir de tu material, con retroalimentación que señala
                            qué repasar y dónde encontrarlo.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider mb-6">
                            Plataforma
                        </h4>
                        <ul className="space-y-4">
                            <li><a href="#features" className="text-gray-500 hover:text-blue-600 text-sm transition-colors">Características</a></li>
                            <li><a href="#how-it-works" className="text-gray-500 hover:text-blue-600 text-sm transition-colors">Cómo funciona</a></li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-gray-300 mb-8"></div>

                <p className="text-gray-500 text-sm">
                    © {currentYear} QuizAI. Todos los derechos reservados.
                </p>

            </div>
        </footer>
    );
};

export default Footer;
