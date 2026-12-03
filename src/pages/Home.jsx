import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Features from '../components/Features';
import HowItWorks from '../components/HowItWorks';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import { Link } from 'react-router-dom';
import { useTituloPagina } from '../hooks/useTituloPagina';

const Home = () => {
    useTituloPagina('QuizAI: exámenes con IA a partir de tus documentos', { completo: true });
    // "/?entrar=1" (p. ej. al restablecer la contraseña) abre directo el inicio de sesión
    const [parametros] = useSearchParams();
    const [isModalOpen, setIsModalOpen] = useState(() => parametros.get('entrar') === '1');
    const [modalMode, setModalMode] = useState('login');

    const openModal = (mode) => {
        setModalMode(mode);
        setIsModalOpen(true);
    };

    return (
        <div className="min-h-screen bg-white font-sans overflow-x-hidden relative">
            <Navbar onOpenAuth={openModal} />
            <main>
                <Hero onComenzar={() => openModal('signup')} />
                <Features />
                <HowItWorks onComenzar={() => openModal('signup')} />
            </main>
            <Footer />
            <AuthModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialMode={modalMode}
            />
        </div>
    );
};

export default Home;