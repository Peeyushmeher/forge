import type { SiteDoc } from '@/lib/blocks/schema';
import { createServiceClient } from '@/lib/supabase/server';

// All helpers use the service-role client: B3's orchestrator runs in a long-lived
// Node process (not a request), and the public /s/[id] route reads published
// projects without a user session. RLS is enforced for user-scoped UI access via
// the cookie-bound server client elsewhere.

export async function createProject(
  ownerId: string,
  brief: string,
): Promise<{ id: string }> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('projects')
    .insert({ owner: ownerId, brief, status: 'draft' })
    .select('id')
    .single();
  if (error) throw new Error(`createProject failed: ${error.message}`);
  return { id: data.id as string };
}

export async function getProject(id: string): Promise<{
  id: string;
  owner: string;
  brief: string;
  name: string;
  status: string;
  site_doc: SiteDoc | null;
}> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('projects')
    .select('id, owner, brief, name, status, site_doc')
    .eq('id', id)
    .single();
  if (error) throw new Error(`getProject failed: ${error.message}`);
  return {
    id: data.id as string,
    owner: data.owner as string,
    brief: data.brief as string,
    name: (data.name as string | null) ?? '',
    status: data.status as string,
    site_doc: (data.site_doc as SiteDoc | null) ?? null,
  };
}

export async function saveSiteDoc(
  projectId: string,
  doc: SiteDoc,
): Promise<void> {
  const supabase = createServiceClient();
  // Upsert: the build route mints the projectId up-front, so the row may not exist
  // yet. published:true makes the generated site readable on the public /s/[id] route.
  const { error } = await supabase
    .from('projects')
    .upsert(
      {
        id: projectId,
        brief: doc.project?.brief ?? '',
        name: doc.project?.name ?? null,
        site_doc: doc,
        status: 'done',
        published: true,
      },
      { onConflict: 'id' },
    );
  if (error) throw new Error(`saveSiteDoc failed: ${error.message}`);
}

export async function createRun(projectId: string): Promise<{ id: string }> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('runs')
    .insert({ project_id: projectId, status: 'running' })
    .select('id')
    .single();
  if (error) throw new Error(`createRun failed: ${error.message}`);
  return { id: data.id as string };
}

export async function finishRun(
  runId: string,
  stats: { total_calls: number; total_tokens: number; status: string },
): Promise<void> {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from('runs')
    .update({
      total_calls: stats.total_calls,
      total_tokens: stats.total_tokens,
      status: stats.status,
      ended_at: new Date().toISOString(),
    })
    .eq('id', runId);
  if (error) throw new Error(`finishRun failed: ${error.message}`);
}
