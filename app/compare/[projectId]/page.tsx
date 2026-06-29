// Side-by-side speed compare panel (B7). Cerebras/Gemma vs Gemini baseline.
// Self-contained: needs no project data — projectId is just a label/seed and the
// prompt defaults to a fixed demo string the user can override.
import CompareClient from './CompareClient';

export const dynamic = 'force-dynamic';

export default async function ComparePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <CompareClient projectId={projectId} />;
}
