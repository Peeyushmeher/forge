import BuildTheater from "@/components/theater/BuildTheater";

export const dynamic = "force-dynamic";

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function BuildPage(props: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { projectId } = await props.params;
  const sp = await props.searchParams;
  const runId = first(sp.run);
  const brief = first(sp.brief);
  return <BuildTheater projectId={projectId} runId={runId} brief={brief} />;
}
