import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '../config/api';
import { getAuctionSnapshot } from '../services/auctionApi';
import {
  AuctionBidView,
  AuctionPlayerView,
  LiveAuctionSnapshot,
  TeamPurseView,
} from '../types/auction';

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
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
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

    socket.on('auction:player_changed', (payload: { player: AuctionPlayerView | null }) => {
      setSnapshot((prev) => (prev ? { ...prev, currentPlayer: payload.player } : prev));
      socket.emit('auction:request_snapshot');
    });

    socket.on('team:purse_updated', (payload: { teamPurses: TeamPurseView[] }) => {
      setSnapshot((prev) => (prev ? { ...prev, teamPurses: payload.teamPurses } : prev));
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

    socket.on('auction:bid', (payload: { bid: AuctionBidView; player?: AuctionPlayerView }) => {
      setLastBidAlert(payload.bid);
      if (payload.player) {
        setSnapshot((prev) => (prev ? { ...prev, currentPlayer: payload.player! } : prev));
      }
      setTimeout(() => setLastBidAlert(null), 3500);
    });

    socket.on('auction:player_sold', (payload: { player: AuctionPlayerView }) => {
      setOutcomeBanner({ type: 'SOLD', player: payload.player });
      socket.emit('auction:request_snapshot');
      setTimeout(() => setOutcomeBanner(null), 5000);
    });

    socket.on('auction:player_unsold', (payload: { player: AuctionPlayerView }) => {
      setOutcomeBanner({ type: 'UNSOLD', player: payload.player });
      socket.emit('auction:request_snapshot');
      setTimeout(() => setOutcomeBanner(null), 4000);
    });

    // Reliable fallback polling every 2s if socket is disconnected, plus instant sync on tab focus
    const pollTimer = setInterval(() => {
      if (!socket.connected) {
        refresh();
      }
    }, 2000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (socket.connected) {
          socket.emit('auction:request_snapshot');
        } else {
          refresh();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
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
