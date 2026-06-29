// GET /api/build/[runId]/stream — Server-Sent Events feed of RunEvents for a run.
// Subscribes to the run bus via onRun() and pushes each event as `data: <json>`.
// Cleans up the listener when the client disconnects / the stream is cancelled.
import { onRun, type RunEvent } from '@/lib/swarm/bus';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  ctx: { params: Promise<{ runId: string }> },
): Promise<Response> {
  const { runId } = await ctx.params;
  const encoder = new TextEncoder();
  let off: (() => void) | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (e: unknown) => {
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`)); } catch { /* closed */ }
      };
      // Open handshake so the client knows the channel is live.
      send({ runId, agent: 'sse', phase: 'open', status: 'start', ts: Date.now() } satisfies RunEvent);

      off = onRun(runId, (e) => send(e));

      const close = () => {
        off?.();
        off = undefined;
        try { controller.close(); } catch { /* already closed */ }
      };
      req.signal.addEventListener('abort', close);
    },
    cancel() {
      off?.();
      off = undefined;
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
