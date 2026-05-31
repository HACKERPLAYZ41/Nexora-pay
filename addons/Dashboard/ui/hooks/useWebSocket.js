import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../pages/_app';

export const useWebSocket = () => {
    const { token } = useAuth();
    const [socket, setSocket] = useState(null);
    const [logs, setLogs] = useState([]);
    const [updates, setUpdates] = useState(null);

    useEffect(() => {
        if (!token) return;

        const socketInstance = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000', {
            auth: { token }
        });

        socketInstance.on('connect', () => {
            console.log('Connected to WebSocket');
        });

        socketInstance.on('log', (newLog) => {
            setLogs(prev => [newLog, ...prev].slice(0, 50));
        });

        socketInstance.on('payment_update', (data) => {
            setUpdates(data);
        });

        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect();
        };
    }, [token]);

    return { socket, logs, updates };
};
