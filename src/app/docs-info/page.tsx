export default function DocsInfoPage() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Docs live in the repo</h1>
      <p className="text-sm text-zinc-600">
        Architecture notes and Mermaid request-flow diagrams are in{" "}
        <code className="rounded bg-zinc-100 px-1 py-0.5">docs/architecture.md</code>
        . Smoke checklist for vợ:{" "}
        <code className="rounded bg-zinc-100 px-1 py-0.5">docs/smoke.md</code>.
      </p>
    </div>
  );
}
