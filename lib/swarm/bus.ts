// Run event bus. Orchestrator/agents emit; the SSE endpoint subscribes per runId.
import { EventEmitter } from 'events';

export type AgentStatus = 'start' | 'done' | 'error';
export interface RunEvent {
  runId: string;
  agent: string;
  phase: string;
  status: AgentStatus;
  tokens?: number;
  ms?: number;
  keyId?: number;
  ts: number;
  data?: unknown;
}

// Survive Next.js HMR by stashing on globalThis.
const g = globalThis as unknown as { __forgeBus?: EventEmitter };
const bus = g.__forgeBus ?? (g.__forgeBus = new EventEmitter());
bus.setMaxListeners(0);

export function emitRun(e: Omit<RunEvent, 'ts'>): RunEvent {
  const full: RunEvent = { ...e, ts: Date.now() };
  bus.emit('event', full);
  bus.emit(`run:${e.runId}`, full);
  return full;
}
export function onRun(runId: string, fn: (e: RunEvent) => void): () => void {
  bus.on(`run:${runId}`, fn);
  return () => bus.off(`run:${runId}`, fn);
}
