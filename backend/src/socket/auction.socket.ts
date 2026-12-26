import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';
import { auctionService } from '../services/auction.service';

let ioInstance: SocketIOServer | null = null;

export function initAuctionSocket(httpServer: http.Server): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.frontendUrls.includes(origin) || env.nodeEnv !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by Socket.IO CORS'), false);
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  auctionService.setBroadcaster({
    emitEvent: (event, payload) => {
      io.emit(event, payload);
    },
    emitSnapshot: (snapshot) => {
      io.emit('auction:snapshot', snapshot);
    },
  });

  io.on('connection', async (socket) => {
    try {
      const snapshot = await auctionService.getSnapshot();
      socket.emit('auction:snapshot', snapshot);
    } catch {
      // Database may not be ready yet; client can retry via REST
    }

    socket.on('auction:request_snapshot', async () => {
      try {
        const snapshot = await auctionService.getSnapshot();
        socket.emit('auction:snapshot', snapshot);
      } catch {
        // Ignore transient failure
      }
    });
  });

  ioInstance = io;
  return io;
}

export function getAuctionSocket(): SocketIOServer | null {
  return ioInstance;
}
