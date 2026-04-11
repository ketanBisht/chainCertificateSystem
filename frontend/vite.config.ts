import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    global: 'window',
  },
  resolve: {
    alias: {
      '@solana/web3.js': path.resolve(__dirname, 'node_modules/@solana/web3.js'),
    },
  },
})
