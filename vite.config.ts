import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' — GitHub Pages 등 하위 경로 호스팅에서도 동작하도록
export default defineConfig({
  plugins: [react()],
  base: './',
})
