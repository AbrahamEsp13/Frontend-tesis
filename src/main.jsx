import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { aplicarTema, temaOscuroGuardado } from './utils/tema'

// Antes de pintar: así el modo oscuro se mantiene al recargar cualquier pantalla
aplicarTema(temaOscuroGuardado())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
