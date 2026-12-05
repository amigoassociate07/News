import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dotenv from 'dotenv'

dotenv.config()

function mountApiRoute(server, route, modulePath, { parseJsonBody = false } = {}) {
  server.middlewares.use(route, async (req, res, next) => {
    try {
      if (parseJsonBody) {
        let rawBody = ''
        for await (const chunk of req) {
          rawBody += chunk
        }
        req.body = rawBody ? JSON.parse(rawBody) : {}
      }

      res.status = (code) => {
        res.statusCode = code
        return res
      }
      res.json = (data) => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      }
      res.send = (body) => {
        res.end(body)
      }

      const { default: handler } = await server.ssrLoadModule(modulePath)
      await handler(req, res)
    } catch (err) {
      next(err)
    }
  })
}

function localApiPlugin() {
  return {
    name: 'local-api-routes',
    configureServer(server) {
      mountApiRoute(server, '/api/chat', '/api/chat.js', { parseJsonBody: true })
      mountApiRoute(server, '/api/rss', '/api/rss.js')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApiPlugin()],
  server: {
    host: true,
    port: 5173,
    open: true,
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          recharts: ['recharts'],
        },
      },
    },
  },
})

