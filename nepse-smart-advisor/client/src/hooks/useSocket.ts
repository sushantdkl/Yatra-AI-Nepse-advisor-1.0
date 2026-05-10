import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

interface SocketState {
  socket: Socket | null;
  isConnected: boolean;
  latestAlert: string | null;
}

const useSocket = (): SocketState => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [latestAlert, setLatestAlert] = useState<string | null>(null);

  useEffect(() => {
    const s: Socket = io(SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    setSocket(s);

    const handleConnect = () => {
      setIsConnected(true);
      setLatestAlert('Connected to live market stream');
      console.info('[socket] connected');
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      setLatestAlert('Connection lost, reconnecting...');
      toast.error('Connection lost, reconnecting...');
      console.warn('[socket] disconnected, attempting reconnect');
    };

    s.on('connect', handleConnect);
    s.on('disconnect', handleDisconnect);

    return () => {
      s.off('connect', handleConnect);
      s.off('disconnect', handleDisconnect);
      s.disconnect();
    };
  }, []);

  return { socket, isConnected, latestAlert };
};

export default useSocket;
