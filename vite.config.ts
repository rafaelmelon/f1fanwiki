/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Runs the Vercel function during `npm run dev` (without Vercel's cache). */
function localF1Function(): Plugin {
  return {
    name: 'local-f1-function',
    configureServer(server) {
      server.middlewares.use('/api/f1', async (req, res, next) => {
        try {
          const { GET } = await server.ssrLoadModule('/api/f1.ts')
          const answer: Response = await GET(new Request(`http://localhost${req.originalUrl}`))
          res.statusCode = answer.status
          answer.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(await answer.text())
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localF1Function()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
