import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import songsPlugin from './vite-plugins/songs.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), songsPlugin()],
})
