const types = [
  ["Process Plays", "ELT"],
  ["Tool guides", "System owners"],
  ["SOPs, checklists, onboarding guides, templates, and best practices", "Discipline leads"],
];

const signals = [
  ["Doc counts and freshness", "Waiting on the How We Work shared drive."],
  ["Docs due for an update", "No source yet, so nothing is flagged."],
  ["Docs with no owner", "Owners will come from the shared people table."],
  ["Active solutions with no SOP", "Solutions Directory has not been linked."],
];

export default function HowWeWorkPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Build second</p>
        <h1 className="font-display text-4xl tracking-tight">How We Work</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          This is where decisions land. Documentation moves into one Google shared drive named How We Work, and the
          HubSpot Knowledge Base is retired. The Employee Handbook and HR policies stay on the Intranet. This section
          is the dashboard on top of that drive. The drive is not connected yet.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {signals.map(([title, note]) => (
          <article key={title} className="rounded-2xl border border-dashed border-line bg-card p-5">
            <h2 className="font-medium">{title}</h2>
            <p className="mt-2 text-sm text-muted">{note}</p>
          </article>
        ))}
      </div>
      <section className="rounded-2xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl">Who owns a doc</h2>
        <dl className="mt-4 divide-y divide-line text-sm">
          {types.map(([type, owner]) => (
            <div key={type} className="grid gap-1 py-3 sm:grid-cols-[1.4fr_0.6fr]">
              <dt>{type}</dt>
              <dd className="text-muted">{owner}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="rounded-2xl border border-line bg-card p-5 text-sm leading-6">
        <h2 className="font-display text-2xl">Ask How We Work</h2>
        <p className="mt-2 text-muted">
          The chat that answers only from these docs, and shows the source, owner, and last update, comes after the
          drive is the source of truth.
        </p>
      </section>
    </div>
  );
}
