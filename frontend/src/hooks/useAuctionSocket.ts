import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '../config/api';
import { getAuctionSnapshot } from '../services/auctionApi';
import { AuctionBidView, AuctionPlayerView, LiveAuctionSnapshot } from '../types/auction';

export interface AuctionOutcomeBanner {
  type: 'SOLD' | 'UNSOLD';
  player: AuctionPlayerView;
}

export function useAuctionSocket() {
  const [snapshot, setSnapshot] = useState<LiveAuctionSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastBidAlert, setLastBidAlert] = useState<AuctionBidView | null>(null);
  const [outcomeBanner, setOutcomeBanner] = useState<AuctionOutcomeBanner | null>(null);
  const socketRef = useRef<Socket | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await getAuctionSnapshot();
      setSnapshot(data);
      setError(null);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Unable to load auction state.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    const socketUrl = API_URL.replace(/\/api\/?$/, '');
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('auction:request_snapshot');
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('auction:snapshot', (nextSnapshot: LiveAuctionSnapshot) => {
      setSnapshot(nextSnapshot);
      setLoading(false);
      setError(null);
    });

    socket.on(
      'auction:timer_update',
      (payload: { timerRemaining: number; timerRunning: boolean }) => {
        setSnapshot((prev) =>
          prev
            ? {
                ...prev,
                timerRemaining: payload.timerRemaining,
                timerRunning: payload.timerRunning,
              }
            : prev
        );
      }
    );

    socket.on('auction:bid', (payload: { bid: AuctionBidView }) => {
      setLastBidAlert(payload.bid);
      setTimeout(() => setLastBidAlert(null), 3500);
    });

    socket.on('auction:player_sold', (payload: { player: AuctionPlayerView }) => {
      setOutcomeBanner({ type: 'SOLD', player: payload.player });
      setTimeout(() => setOutcomeBanner(null), 5000);
    });

    socket.on('auction:player_unsold', (payload: { player: AuctionPlayerView }) => {
      setOutcomeBanner({ type: 'UNSOLD', player: payload.player });
      setTimeout(() => setOutcomeBanner(null), 4000);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [refresh]);

  return {
    snapshot,
    loading,
    connected,
    error,
    lastBidAlert,
    outcomeBanner,
    clearOutcomeBanner: () => setOutcomeBanner(null),
    refresh,
  };
}
