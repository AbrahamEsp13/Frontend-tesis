import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { restablecerPassword, verificarEnlace } from '../api/auth';

const MIN_PASSWORD = 8;
const campo = 'w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white';

/**
 * 4.7: página del enlace que llega por correo. Comprueba el enlace, pide la contraseña nueva dos
 * veces y, al terminar, manda a iniciar sesión. Es pública (no requiere sesión) y siempre en modo claro,
 * como la página de inicio.
 */
function Restablecer() {
  const [parametros] = useSearchParams();
  const token = parametros.get('token') ?? '';
  const [estado, setEstado] = useState(token ? 'verificando' : 'invalido'); // verificando | listo | invalido | hecho
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState(token ? null : 'Falta el enlace. Ábrelo desde el correo que te enviamos.');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let vigente = true;
    verificarEnlace(token)
      .then((datos) => { if (vigente) { setCorreo(datos.correo); setEstado('listo'); } })
      .catch((err) => { if (vigente) { setError(err.message); setEstado('invalido'); } });
    return () => { vigente = false; };
  }, [token]);

  const enviar = async (e) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    if (password !== confirmacion) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await restablecerPassword(token, password);
      setEstado('hecho');
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8">
        <Link to="/" className="text-blue-600 font-bold text-xl block mb-6">QuizAI</Link>

        {estado === 'verificando' && <p className="text-gray-500 font-bold">Comprobando el enlace...</p>}

        {estado === 'invalido' && (
          <>
            <h1 className="text-2xl font-extrabold text-gray-900 mb-3">Este enlace no sirve</h1>
            <p className="text-gray-600 mb-6" role="alert">{error}</p>
            <Link to="/?entrar=1" className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl">Ir a iniciar sesión</Link>
          </>
        )}

        {estado === 'listo' && (
          <form onSubmit={enviar} className="space-y-5">
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Elige una contraseña nueva</h1>
              <p className="text-gray-500 text-sm">Para la cuenta {correo}.</p>
            </div>
            <div>
              <label htmlFor="password-nueva" className="block text-sm font-medium text-gray-700 mb-1">Contraseña nueva</label>
              <input id="password-nueva" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required
                placeholder={`Mínimo ${MIN_PASSWORD} caracteres`} value={password} onChange={(e) => setPassword(e.target.value)} className={campo} />
            </div>
            <div>
              <label htmlFor="password-confirmacion" className="block text-sm font-medium text-gray-700 mb-1">Repítela</label>
              <input id="password-confirmacion" type="password" autoComplete="new-password" required
                value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} className={campo} />
            </div>
            {error && <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl p-3" role="alert">{error}</p>}
            <button type="submit" disabled={enviando} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-600/30 cursor-pointer disabled:opacity-60">
              {enviando ? 'Guardando...' : 'Guardar contraseña'}
            </button>
            <p className="text-xs text-gray-500">Al cambiarla se cerrará tu sesión en los demás dispositivos.</p>
          </form>
        )}

        {estado === 'hecho' && (
          <>
            <h1 className="text-2xl font-extrabold text-gray-900 mb-3">Contraseña actualizada</h1>
            <p className="text-gray-600 mb-6">Ya puedes iniciar sesión con tu contraseña nueva.</p>
            <Link to="/?entrar=1" className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl">Iniciar sesión</Link>
          </>
        )}
      </div>
    </main>
  );
}

export default Restablecer;
