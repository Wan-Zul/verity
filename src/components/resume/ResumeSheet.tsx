import type { ResumeDoc } from "@/lib/resume-doc";

// The resume on screen, laid out like the PDF download: one column, ruled
// section headings, photo top right. Always white paper, in both themes.
export function ResumeSheet({ doc, photoUrl, className = "" }: { doc: ResumeDoc; photoUrl?: string | null; className?: string }) {
  return (
    <article
      aria-label="Resume preview"
      className={`paper rounded-md border border-border bg-surface p-6 text-[13px] leading-relaxed text-foreground shadow-paper sm:p-8 ${className}`}
    >
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-bold uppercase tracking-wide">{doc.name}</h2>
          {doc.headline && <p className="mt-0.5 font-semibold">{doc.headline}</p>}
          {doc.contact.length > 0 && <p className="mt-0.5 text-muted-foreground">{doc.contact.join(" · ")}</p>}
        </div>
        {photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- private, same-origin, already small
          <img src={photoUrl} alt="" width={72} height={88} className="h-[88px] w-[72px] shrink-0 rounded-sm object-cover" />
        )}
      </header>

      {doc.summary && (
        <Section title="Professional summary">
          <p>{doc.summary}</p>
        </Section>
      )}
      {doc.skillGroups.length > 0 && (
        <Section title="Skills">
          {doc.skillGroups.map((g) => (
            <p key={g.category}>
              <span className="font-semibold">{g.category}:</span> {g.items.join(" · ")}
            </p>
          ))}
        </Section>
      )}
      {doc.sections.map((s) => (
        <Section key={s.title} title={s.title}>
          {s.kind === "entries" ? (
            s.entries.map((e, i) => (
              <div key={i} className="mt-2 first:mt-0">
                <div className="flex justify-between gap-4 font-semibold">
                  <span>{e.title}</span>
                  {e.period && <span className="shrink-0 tabular">{e.period}</span>}
                </div>
                {e.subtitle && <p className="italic text-muted-foreground">{e.subtitle}</p>}
                {e.bullets.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {e.bullets.map((b, j) => (
                      <li key={j}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))
          ) : (
            <ul className="list-disc space-y-0.5 pl-5">
              {s.lines.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          )}
        </Section>
      ))}
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4">
      <h3 className="mb-1.5 border-b border-foreground/40 pb-0.5 text-[13px] font-bold uppercase tracking-wide">{title}</h3>
      {children}
    </section>
  );
}
