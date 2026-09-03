import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Force a SINGLE copy of three. react-force-graph-3d bundles three 0.185
  // internally; without dedupe our SpriteText objects get built with a second
  // copy and the renderer throws `matrixWorld.determinantAffine is not a
  // function`, leaving the graph blank.
  resolve: {
    dedupe: ['three'],
  },
  server: {
    port: 5177,
    host: true,
  },
})
