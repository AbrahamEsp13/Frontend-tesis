import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { aplicarTema, temaOscuroGuardado } from './utils/tema'
import { escucharInstalacion, registrarServiceWorker } from './utils/dispositivo'

// Antes de pintar: así el modo oscuro se mantiene al recargar cualquier pantalla
aplicarTema(temaOscuroGuardado())

// 6.11: app instalable y avisos aunque no esté abierta
escucharInstalacion()
registrarServiceWorker()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
