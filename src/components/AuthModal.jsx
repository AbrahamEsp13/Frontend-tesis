import { iniciarSesion, registrarUsuario, solicitarRecuperacion } from '../api/auth';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSesion } from '../context/sesion';
import { esperarServidor, servidorDespierto } from '../api/servidor';
import { hayUnionPendiente, tomarUnionPendiente } from '../utils/unirse';

const AuthModal = ({ isOpen, onClose, initialMode }) => {
    const [isLogin, setIsLogin] = useState(initialMode === 'login');
    const navigate = useNavigate();
    const { iniciarSesion: guardarSesion } = useSesion();

    // --- NUEVOS ESTADOS PARA CAPTURAR LOS DATOS DEL FORMULARIO ---
    const [nombre, setNombre] = useState('');
    const [correo, setCorreo] = useState('');
    const [password, setPassword] = useState('');
    const [rol, setRol] = useState('estudiante'); // Por defecto seleccionamos estudiante

    // --- NUEVO ESTADO PARA EL MENSAJE VISUAL ---
    const [feedback, setFeedback] = useState({ tipo: '', texto: '' });

    // 4.7: "¿Olvidaste tu contraseña?" -> se pide el correo y se envía un enlace
    const [recuperando, setRecuperando] = useState(false);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        setIsLogin(initialMode === 'login');
        setRecuperando(false);
    }, [initialMode]);

    // El servidor se despierta en cuanto se abre el modal, mientras el usuario escribe
    useEffect(() => {
        if (isOpen) esperarServidor();
    }, [isOpen]);

    // Mientras se envía: si el servidor está apagado, se avisa que está encendiendo (puede tardar ~1 min)
    const [cargando, setCargando] = useState(false);
    const [encendiendo, setEncendiendo] = useState(false);

    /** Espera a que el servidor responda y después hace la petición. */
    const conServidor = async (peticion) => {
        if (!servidorDespierto()) {
            const aviso = setTimeout(() => setEncendiendo(true), 1500);
            const listo = await esperarServidor();
            clearTimeout(aviso);
            setEncendiendo(false);
            if (!listo) throw new Error('El servidor no responde. Revisa tu conexión e inténtalo de nuevo en un momento.');
        }
        return peticion();
    };

    const handleRecuperar = async (e) => {
        e.preventDefault();
        setEnviando(true);
        setFeedback({ tipo: '', texto: '' });
        try {
            const { mensaje } = await conServidor(() => solicitarRecuperacion(correo));
            setFeedback({ tipo: 'exito', texto: mensaje });
        } catch (error) {
            setFeedback({ tipo: 'error', texto: error.message });
        } finally {
            setEnviando(false);
        }
    };

    const volverAlLogin = () => {
        setRecuperando(false);
        setIsLogin(true);
        setFeedback({ tipo: '', texto: '' });
    };

    const handleAuth = async (e) => {
        e.preventDefault();
        if (cargando) return;
        setFeedback({ tipo: '', texto: '' }); // Limpiamos mensajes anteriores
        setCargando(true);

        try {
            if (isLogin) {
                // --- LÓGICA DE INICIAR SESIÓN ---
                const data = await conServidor(() => iniciarSesion(correo, password));

                // Guardamos la sesión con su token JWT (el contexto la persiste en localStorage)
                guardarSesion(data.usuario, data.token);

                onClose();
                // 6.9: si llegó por el QR de una clase, vuelve a ese enlace
                navigate(tomarUnionPendiente() ?? '/app');

            } else {
                // --- LÓGICA DE REGISTRO ---
                await conServidor(() => registrarUsuario({ nombre, correo, password, rol }));

                // Reemplazamos el alert con nuestro feedback verde
                setFeedback({ tipo: 'exito', texto: "¡Cuenta creada! Ya puedes iniciar sesión." });

                setPassword('');

                // Le damos 2 segundos para que lea el mensaje antes de cambiar a la pantalla de login
                setTimeout(() => {
                    setIsLogin(true);
                    setFeedback({ tipo: '', texto: '' });
                }, 2000);
            }
        } catch (error) {
            // Reemplazamos el alert de error con nuestro feedback rojo
            setFeedback({ tipo: 'error', texto: error.message });
        } finally {
            setCargando(false);
        }
    };

    const avisoEncendido = encendiendo && (
        <p role="status" className="flex items-start gap-2 p-3 text-sm rounded-xl border bg-marca-50 border-marca-200 text-marca-800 m-0">
            <span className="w-4 h-4 mt-0.5 shrink-0 border-2 border-marca-300 border-t-marca-700 rounded-full animate-spin" aria-hidden="true" />
            <span>Estamos encendiendo el servidor. La primera vez del día puede tardar hasta un minuto; no cierres esta ventana.</span>
        </p>
    );
    const girando = <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" aria-hidden="true" />;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 z-[100] bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        transition={{ type: "spring", duration: 0.5 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative overflow-hidden"
                    >
                        <button onClick={onClose} className="absolute top-6 right-6 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>

                        <h3 className="text-3xl font-extrabold text-gray-900 mb-2">
                            {recuperando ? 'Recupera tu contraseña' : isLogin ? 'Bienvenido de nuevo' : 'Crea una cuenta nueva'}
                        </h3>
                        <p className="text-gray-500 mb-8">
                            {recuperando
                                ? 'Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una contraseña nueva.'
                                : isLogin ? 'Por favor, introduce tus datos para iniciar sesión.' : 'Comienza a transformar tus PDFs en cuestionarios hoy.'}
                        </p>

                        {!recuperando && hayUnionPendiente() && (
                            <p role="status" className="flex items-start gap-2 p-3 mb-6 text-sm rounded-xl border bg-marca-50 border-marca-200 text-marca-800">
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">qr_code_2</span>
                                <span>Abriste el enlace de una clase. Inicia sesión con tu cuenta de estudiante (o créala) y después confirmas que te unes.</span>
                            </p>
                        )}

                        {/* --- CAJA DE MENSAJES DE FEEDBACK --- */}
                            {feedback.texto && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`p-4 mb-6 text-sm font-medium rounded-xl border ${
                                        feedback.tipo === 'exito'
                                        ? 'bg-green-50 border-green-200 text-green-700'
                                        : 'bg-red-50 border-red-200 text-red-700'
                                    }`}
                                >
                                    {feedback.texto}
                                </motion.div>
                            )}
                            {/* ------------------------------------- */}

                        {recuperando ? (
                            <form className="space-y-5" onSubmit={handleRecuperar}>
                                <div>
                                    <label htmlFor="correo-recuperacion" className="block text-sm font-medium text-gray-700 mb-1">Correo</label>
                                    <input
                                        id="correo-recuperacion"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="tuNombre@ejemplo.com"
                                        value={correo}
                                        onChange={(e) => setCorreo(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-marca-600 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                                    />
                                </div>
                                {avisoEncendido}
                                <button type="submit" disabled={enviando} aria-busy={enviando} className="w-full bg-marca-600 hover:bg-marca-700 text-white font-bold py-3.5 rounded-xl transition-colors shadow-lg shadow-marca-600/30 cursor-pointer disabled:opacity-70 disabled:cursor-wait flex items-center justify-center gap-2">
                                    {enviando && girando}
                                    {enviando ? 'Enviando...' : 'Enviarme el enlace'}
                                </button>
                                <p className="text-center text-sm">
                                    <button type="button" onClick={volverAlLogin} className="text-marca-600 font-bold hover:underline cursor-pointer">Volver a iniciar sesión</button>
                                </p>
                            </form>
                        ) : (<>
                        <form className="space-y-5" onSubmit={handleAuth}>

                            {!isLogin && (
                                <>
                                    {/* Campo Nombre */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo</label>
                                        <input
                                            type="text"
                                            placeholder="John Doe"
                                            value={nombre}
                                            onChange={(e) => setNombre(e.target.value)}
                                            required={!isLogin}
                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-marca-600 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                                        />
                                    </div>

                                    {/* --- NUEVO: SELECCIÓN DE ROL --- */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">¿Cómo usarás QuizAI?</label>
                                        <div className="flex gap-4">
                                            <button
                                                type="button"
                                                onClick={() => setRol('docente')}
                                                className={`flex-1 py-3 px-4 border-2 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer ${rol === 'docente' ? 'border-marca-600 bg-marca-50 text-marca-700' : 'border-gray-200 hover:border-marca-300 text-gray-600'}`}
                                            >
                                                <span className="text-2xl mb-1"></span>
                                                <span className="font-semibold text-sm">Soy Docente</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setRol('estudiante')}
                                                className={`flex-1 py-3 px-4 border-2 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer ${rol === 'estudiante' ? 'border-marca-600 bg-marca-50 text-marca-700' : 'border-gray-200 hover:border-marca-300 text-gray-600'}`}
                                            >
                                                <span className="text-2xl mb-1"></span>
                                                <span className="font-semibold text-sm">Soy Estudiante</span>
                                            </button>
                                        </div>
                                    </div>
                                    {/* ------------------------------- */}
                                </>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Correo</label>
                                <input
                                    type="email"
                                    placeholder="tuNombre@ejemplo.com"
                                    value={correo}
                                    onChange={(e) => setCorreo(e.target.value)}
                                    required
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-marca-600 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="block text-sm font-medium text-gray-700">Contraseña</label>
                                    {isLogin && (
                                        <button type="button" onClick={() => { setRecuperando(true); setFeedback({ tipo: '', texto: '' }); setPassword(''); }} className="text-xs text-marca-600 hover:underline cursor-pointer">
                                            ¿Olvidaste tu contraseña?
                                        </button>
                                    )}
                                </div>
                                <input
                                    type="password"
                                    placeholder={isLogin ? "••••••••" : "Mínimo 8 caracteres"}
                                    autoComplete={isLogin ? "current-password" : "new-password"}
                                    minLength={isLogin ? undefined : 8}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-marca-600 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                                />
                            </div>

                            {avisoEncendido}
                            <button type="submit" disabled={cargando} aria-busy={cargando} className="w-full bg-marca-600 hover:bg-marca-700 text-white font-bold py-3.5 rounded-xl transition-colors shadow-lg shadow-marca-600/30 mt-4 cursor-pointer disabled:opacity-70 disabled:cursor-wait flex items-center justify-center gap-2">
                                {cargando && girando}
                                {cargando
                                    ? (encendiendo ? 'Esperando al servidor...' : isLogin ? 'Iniciando sesión...' : 'Creando cuenta...')
                                    : (isLogin ? 'Iniciar Sesión' : 'Crear Cuenta')}
                            </button>
                        </form>

                        <div className="mt-8 text-center text-sm text-gray-600">
                            {isLogin ? "¿No tienes una cuenta? " : "¿Ya tienes una cuenta? "}
                            <button
                                disabled={cargando}
                                onClick={() => {
                                    setIsLogin(!isLogin);
                                    // Limpiamos el formulario al cambiar de modo
                                    setNombre(''); setCorreo(''); setPassword('');
                                }}
                                className="text-marca-600 font-bold hover:underline cursor-pointer"
                            >
                                {isLogin ? 'Regístrate ahora' : 'Inicia sesión'}
                            </button>
                        </div>
                        </>)}

                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default AuthModal;