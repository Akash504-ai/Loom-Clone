import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { createServer } from 'node:http'
import { Server } from 'socket.io'

import { env } from './config/env.js'
import {
  prisma,
  connectDatabase,
  disconnectDatabase,
} from './config/database.js'
import { errorHandler } from './middleware/errorHandler.js'
import { roomRouter } from './routes/room.routes.js'
import { iceRouter } from './routes/ice.routes.js'
import { uploadRouter } from './routes/uploads/upload.routes.js'
import { trackRouter } from './routes/uploads/track.routes.js'
import { registerSignaling, synchronizeRoom } from './socket/signaling.js'
import { expireRooms } from './services/room.service.js'
import { exportRouter } from './routes/export/export.routes.js'
import { previewRouter } from './routes/export/preview.routes.js'
import { startExportWorker } from './services/export/worker.js'

const app = express()
const httpServer = createServer(app)

app.disable('x-powered-by')

app.use(helmet())

app.use(cors({
  origin: env.CLIENT_URL,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Chunk-Checksum', 'Range'],
  exposedHeaders: ['Content-Disposition', 'Content-Length', 'Content-Range', 'Accept-Ranges'],
}))

app.use(express.json({ limit: '64kb' }))

app.use('/api', rateLimit({
  skip: request => request.path.startsWith('/uploads/'),
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
}))

const io = new Server(httpServer, {
  cors: {
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 128 * 1024,
  pingInterval: 25_000,
  pingTimeout: 20_000,
})

app.get('/health', (_request, response) => {
  response.json({
    status: 'ok',
    service: 'recly-podcast-server',
    version: '2.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  })
})

app.get('/ready', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    response.json({
      status: 'ready',
      database: 'connected',
    })
  } catch {
    response.status(503).json({
      status: 'unavailable',
      database: 'disconnected',
    })
  }
})

const stopSignaling = registerSignaling(io)

app.use('/api/ice', iceRouter)
app.use('/api/uploads', uploadRouter)
app.use('/api/tracks', trackRouter)
app.use('/api/exports', exportRouter)
app.use('/api/preview', previewRouter)

app.use('/api/rooms', (req, res, next) => {
  if (req.method !== 'GET') {
    res.once('finish', () => {
      if (res.statusCode >= 400) return

      const session = (req as import('./middleware/auth.js').AuthenticatedRequest).session

      if (session) {
        void synchronizeRoom(io, session.roomId).catch(error => {
          console.error('[Room synchronization]', error)
        })
      }
    })
  }

  next()
}, roomRouter)

app.use((_request, response) => {
  response.status(404).json({
    error: 'Route not found',
    code: 'NOT_FOUND',
  })
})

app.use(errorHandler)

let expirationRunning = false

const expirationTimer = setInterval(async () => {
  if (expirationRunning) return
  expirationRunning = true

  try {
    const expired = await expireRooms()

    for (const roomId of expired) {
      await synchronizeRoom(io, roomId)
      console.log('[Rooms] Expired:', roomId)
    }
  } catch (error) {
    console.error('[Rooms] Expiration failed:', error)
  } finally {
    expirationRunning = false
  }
}, 10_000)

expirationTimer.unref()

let shuttingDown = false
let stopExportWorker: (() => Promise<void>) | undefined

async function shutdown(signal: string) {
  if (shuttingDown) return
  shuttingDown = true
  clearInterval(expirationTimer)
  stopSignaling()

  console.log(`[Server] Received ${signal}`)

  const timeout = setTimeout(() => process.exit(1), 10_000)
  timeout.unref()

  io.close(async () => {
    try {
      await stopExportWorker?.()
      await disconnectDatabase()
      clearTimeout(timeout)
      process.exit(0)
    } catch {
      process.exit(1)
    }
  })
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))

async function main() {
  await connectDatabase()

  stopExportWorker = await startExportWorker()

  httpServer.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[Server] Recly Podcast Studio v2.0.0`)
    console.log(`[Server] http://localhost:${env.PORT}`)
    console.log(`[Server] Health: http://localhost:${env.PORT}/health`)
    console.log(`[Server] Ready: http://localhost:${env.PORT}/ready`)
  })
}

main().catch(async error => {
  console.error('[Startup]', error)
  await disconnectDatabase().catch(() => {})
  process.exit(1)
})

