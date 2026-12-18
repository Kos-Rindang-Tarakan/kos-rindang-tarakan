import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { seoStaticPagesPlugin } from './src/config/seoBuildPlugin.ts'

export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  plugins: [react(), tailwindcss(), seoStaticPagesPlugin()],
})
