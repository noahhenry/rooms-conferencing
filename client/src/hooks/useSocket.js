import { io } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

// Singleton — persists across navigation so guest events aren't lost between pages
const socket = io(SERVER_URL, { autoConnect: true });

export function useSocket() {
  return socket;
}
