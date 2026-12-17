export type RealtimeConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export interface RealtimeEventPayload {
  eventId?: string;
  type: 'CONNECTED' | 'DATA_CHANGED' | 'NOTIFICATION' | 'FORCE_LOGOUT';
  domain?: string;
  action?: string;
  actorEmail?: string | null;
  title?: string;
  message?: string;
  notificationType?: string;
  timestamp?: string;
}

export interface CreateRealtimeClientOptions {
  token: string;
  onEvent: (event: RealtimeEventPayload) => void;
  onStatusChange: (status: RealtimeConnectionStatus) => void;
  onReconnectSuccess?: () => void;
  onAuthError?: () => void;
}

export interface RealtimeClientHandle {
  close: () => void;
}

const STREAM_URL = `${import.meta.env.VITE_API_URL || '/api'}/realtime/stream`;
const BASE_RETRY_MS = 2000;
const MAX_RETRY_MS = 20000;

export function createRealtimeClient(
  options: CreateRealtimeClientOptions
): RealtimeClientHandle {
  const { token, onEvent, onStatusChange, onReconnectSuccess, onAuthError } = options;

  let closed = false;
  let retryAttempt = 0;
  let hasReconnectedBefore = false;
  let activeController: AbortController | null = null;
  let reconnectTimer: number | null = null;

  const clearReconnectTimer = () => {
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const processBlock = (rawBlock: string) => {
    const trimmed = rawBlock.trim();
    if (!trimmed) return;

    const lines = rawBlock.split('\n');
    const dataLines: string[] = [];

    for (const line of lines) {
      if (!line || line.startsWith(':')) {
        continue;
      }
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (dataLines.length === 0) {
      return;
    }

    try {
      const parsed = JSON.parse(dataLines.join('\n')) as RealtimeEventPayload;
      if (parsed && parsed.type) {
        onEvent(parsed);
      }
    } catch {
      // Bỏ qua payload không đúng định dạng JSON
    }
  };

  const scheduleReconnect = () => {
    if (closed) return;
    hasReconnectedBefore = true;
    onStatusChange('reconnecting');

    const delay = Math.min(BASE_RETRY_MS * Math.pow(2, retryAttempt), MAX_RETRY_MS);
    retryAttempt += 1;

    clearReconnectTimer();
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      if (!closed) {
        void connect();
      }
    }, delay);
  };

  const connect = async () => {
    if (closed || !token) return;

    const controller = new AbortController();
    activeController = controller;

    if (!hasReconnectedBefore) {
      onStatusChange('connecting');
    }

    try {
      const response = await fetch(STREAM_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        signal: controller.signal,
      });

      if (response.status === 401 || response.status === 403) {
        closed = true;
        onStatusChange('disconnected');
        onAuthError?.();
        return;
      }

      if (!response.ok || !response.body) {
        throw new Error(`SSE HTTP ${response.status}`);
      }

      const wasReconnecting = hasReconnectedBefore;
      retryAttempt = 0;
      onStatusChange('connected');
      if (wasReconnecting) {
        hasReconnectedBefore = false;
        onReconnectSuccess?.();
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!closed) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, '\n');

        let separatorIndex = buffer.indexOf('\n\n');
        while (separatorIndex !== -1) {
          const block = buffer.slice(0, separatorIndex);
          buffer = buffer.slice(separatorIndex + 2);
          processBlock(block);
          separatorIndex = buffer.indexOf('\n\n');
        }
      }

      if (!closed) {
        scheduleReconnect();
      }
    } catch (error) {
      if (closed || (error instanceof DOMException && error.name === 'AbortError')) {
        return;
      }
      scheduleReconnect();
    } finally {
      if (activeController === controller) {
        activeController = null;
      }
    }
  };

  void connect();

  return {
    close: () => {
      closed = true;
      clearReconnectTimer();
      if (activeController) {
        activeController.abort();
        activeController = null;
      }
    },
  };
}
