import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
// In production the app is served from https://<user>.github.io/mongo-mastery/
export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/mongo-mastery/' : '/',
  plugins: [react()],
  server: {
    port: 3002
  }
}))
