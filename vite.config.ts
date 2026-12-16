import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { ADMIN_BASE } from './src/lib/adminPath'

/**
 * No `npm run dev` e no `npm run preview`, o painel (/admin...) usa o admin.html, igual à Vercel
 * (vercel.json). Assim o ícone e o nome do painel na tela inicial já vêm certos.
 */
function painelHtml(): Plugin {
  return {
    name: 'painel-html',
    configureServer(server) {
      server.middlewares.use(redirecionarPainel)
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirecionarPainel)
    },
  }
}

function redirecionarPainel(req: { url?: string; headers: { accept?: string } }, _res: unknown, next: () => void) {
  const path = (req.url ?? '').split('?')[0]
  const accept = req.headers.accept ?? ''
  if ((path === ADMIN_BASE || path.startsWith(`${ADMIN_BASE}/`)) && accept.includes('text/html')) {
    req.url = '/admin.html'
  }
  next()
}

export default defineConfig({
  plugins: [react(), painelHtml()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
    },
  },
})
