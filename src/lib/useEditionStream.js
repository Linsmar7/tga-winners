import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Subscreve ao stream SSE (/api/editions/:year/stream) da edição ativa
 * e dispara callbacks estabilizados por ref quando o Admin apura vencedores ou extras.
 */
export function useEditionStream(
  year,
  { onWinnerUpdated, onSideBetUpdated, onEditionUpdated, onBingoUpdated } = {}
) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'connecting' | 'connected' | 'reconnecting'
  const [retryTick, setRetryTick] = useState(0);

  const handlersRef = useRef({
    onWinnerUpdated,
    onSideBetUpdated,
    onEditionUpdated,
    onBingoUpdated,
  });
  handlersRef.current = { onWinnerUpdated, onSideBetUpdated, onEditionUpdated, onBingoUpdated };

  const reconnect = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!year || typeof EventSource === 'undefined') {
      setStatus('idle');
      return;
    }

    setStatus('connecting');
    const es = new EventSource(`/api/editions/${year}/stream`);

    es.onopen = () => setStatus('connected');
    es.addEventListener('connected', () => setStatus('connected'));
    es.onerror = () => setStatus('reconnecting');

    es.addEventListener('winner_updated', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        handlersRef.current.onWinnerUpdated?.(payload);
      } catch {
        // ignore parse errors
      }
    });

    es.addEventListener('side_bet_updated', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        handlersRef.current.onSideBetUpdated?.(payload);
      } catch {
        // ignore parse errors
      }
    });

    es.addEventListener('edition_updated', (ev) => {
      try {
        const payload = ev.data ? JSON.parse(ev.data) : {};
        handlersRef.current.onEditionUpdated?.(payload);
      } catch {
        handlersRef.current.onEditionUpdated?.({});
      }
    });

    es.addEventListener('bingo_updated', (ev) => {
      try {
        const payload = ev.data ? JSON.parse(ev.data) : {};
        handlersRef.current.onBingoUpdated?.(payload);
      } catch {
        handlersRef.current.onBingoUpdated?.({});
      }
    });

    return () => {
      es.close();
      setStatus('idle');
    };
  }, [year, retryTick]);

  return {
    connected: status === 'connected',
    status,
    reconnect,
  };
}
