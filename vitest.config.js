import process from 'node:process'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Zona fija: las fechas se prueban en la hora de México sin importar la de la computadora
process.env.TZ = 'America/Mexico_City'

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.{js,jsx}'],
    environment: 'node', // las que necesitan navegador lo indican con @vitest-environment jsdom
    restoreMocks: true,
  },
})
