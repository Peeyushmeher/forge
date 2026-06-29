// POST /api/build — kick off a swarm build. Fire-and-forget: starts runBuild
// (which runs long, in-process) WITHOUT awaiting, returns the runId immediately
// so the client can subscribe to /api/build/[runId]/stream for the live feed.
import { runBuild } from '@/lib/swarm/orchestrator';
import { emitRun } from '@/lib/swarm/bus';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  let body: { projectId?: string; brief?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'invalid JSON body' }, { status: 400 });
  }

  const brief = (body?.brief ?? '').trim();
  if (!brief) return Response.json({ error: 'brief is required' }, { status: 400 });

  const runId = crypto.randomUUID();
  const projectId = body.projectId ?? crypto.randomUUID();

  // Do NOT await — the build streams progress over the run bus.
  void runBuild({ runId, projectId, brief }).catch((e) => {
    emitRun({ runId, agent: 'orchestrator', phase: 'fatal', status: 'error', data: String((e as Error)?.message ?? e) });
  });

  return Response.json({ runId, projectId });
}
