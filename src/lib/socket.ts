// src/lib/socket.ts
import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';

let socket: Socket | null = null;

export const connectSocket = (): Socket | null => {
  const token = useAuthStore.getState().token;
  if (!token) return null;

  if (socket?.connected) return socket;

  const url = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

  socket = io(url, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socket.on('connect', () => {
    // eslint-disable-next-line no-console
    console.log('🔌 Socket connected:', socket?.id);
  });

  socket.on('connect_error', (err) => {
    // eslint-disable-next-line no-console
    console.error('Socket connect_error:', err.message);
  });

  return socket;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = (): Socket | null => socket;