import { NextRequest, NextResponse } from 'next/server';
import { io } from 'socket.io-client';
import { ACCESS_COOKIE } from '@/features/auth/server/cookies';

const BACKEND_ORIGIN = new URL(process.env.BACKEND_URL || 'http://localhost:8000').origin;
/** Keeps proxies from closing a quiet connection. */
const HEARTBEAT_MS = 25_000;

/**
 * Relays the approval socket of the backend to the browser as server-sent events. The access token
 * stays in its httpOnly cookie. The stream ends with the socket; the browser then opens another.
 */
export function GET(request: NextRequest) {
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { statusCode: 401, message: 'Authentication required' },
      { status: 401 }
    );
  }

  let close = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      const socket = io(`${BACKEND_ORIGIN}/approvals`, {
        auth: { token },
        transports: ['websocket'],
        reconnection: false
      });
      let open = true;
      const write = (text: string) => open && controller.enqueue(encoder.encode(text));
      const send = (name: string, data?: unknown) =>
        write(`data: ${JSON.stringify({ name, data })}\n\n`);
      const heartbeat = setInterval(() => write(': ping\n\n'), HEARTBEAT_MS);

      close = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        socket.close();
        try {
          controller.close();
        } catch {
          // The browser has already gone.
        }
      };

      socket.on('connect', () => send('ready'));
      socket.onAny((name: string, data: unknown) => send(name, data));
      socket.on('connect_error', () => close());
      socket.on('disconnect', () => close());
      request.signal.addEventListener('abort', () => close());
    },
    cancel: () => close()
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no'
    }
  });
}
