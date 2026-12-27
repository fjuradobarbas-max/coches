import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Rutas relativas: funciona en https://usuario.github.io/coches/
export default defineConfig({ base: './', plugins: [react()] })
