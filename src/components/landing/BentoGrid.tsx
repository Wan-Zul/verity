import { BellRing, FileDown, MessagesSquare } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { StatusChip } from "@/lib/status";
import { SourcedBullet } from "./Devices";

// What you get, each shown by a small piece of the real interface instead of
// an icon. Cells differ in size by how much each feature matters.
export function BentoGrid() {
  return (
    <Reveal className="mt-10 grid gap-x-5 gap-y-8 md:grid-cols-6">
      <Cell tone="navy" className="md:col-span-4 md:row-span-2" title="Get interviews without bluffing" body="Every tailored bullet links back to something in your profile, so you can defend each line when the interviewer asks.">
        <div className="paper mt-6 space-y-4 rounded-lg border border-border bg-surface p-5 shadow-soft">
          <SourcedBullet
            text="Wrote 96 integration tests with pytest, raising the service's pipeline pass rate from 78% to 99%"
            source="Backend Developer Intern, FinTech Solutions"
          />
          <SourcedBullet
            text="Tutored 30+ first-year students weekly in Java and data structures; 87% of regular attendees passed with credit"
            source="Peer Tutor, UM Programming Club"
          />
        </div>
      </Cell>

      <Cell tone="gold" className="md:col-span-2" title="Know what's missing" body="The job's requirements your profile can't prove yet, in plain words.">
        <div className="mt-5 rounded-lg border border-dashed border-warning/70 bg-warning-bg px-4 py-3 text-sm text-foreground">
          <span className="font-semibold text-warning">Missing:</span> message queues (RabbitMQ, Kafka). Verity won&rsquo;t claim it.
        </div>
      </Cell>

      <Cell tone="muted" className="md:col-span-2" title="Never lose track" body="A follow-up reminder a week after you apply.">
        <div className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3 text-sm">
          <span className="flex min-w-0 items-center gap-2">
            <BellRing size={16} className="shrink-0 text-accent-ink" aria-hidden="true" />
            <span className="truncate">Follow up with PayNex</span>
          </span>
          <StatusChip status="Applied" />
        </div>
      </Cell>

      <Cell tone="plain" className="md:col-span-3" title="A PDF that ATS can read" body="Single column, clean headings, your photo if you add one. One click from the tracker.">
        <div className="mt-5 flex items-center gap-3 text-sm">
          <span className="flex h-11 w-9 items-center justify-center rounded-sm border border-border bg-surface shadow-soft">
            <FileDown size={16} className="text-foreground" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-semibold">Nurul_Iman_PayNex.pdf</span>
            <span className="text-muted-foreground">1 page, ready to upload</span>
          </span>
        </div>
      </Cell>

      <Cell tone="plain" className="md:col-span-3" title="Cover letter and interview prep" body="Each job also gets a cover letter and likely questions, built from the same facts.">
        <div className="mt-5 flex items-start gap-3 text-sm italic text-muted-foreground">
          <MessagesSquare size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
          <span>&ldquo;Tell me about a time you made a process faster.&rdquo;</span>
        </div>
      </Cell>
    </Reveal>
  );
}

// Surfaces differ on purpose: the headline feature sits on navy, the warning
// on gold, the rest get quieter grounds so the grid has a clear lead.
const TONES = {
  navy: { box: "rounded-3xl bg-navy p-8", title: "text-2xl text-white", body: "text-white/70" },
  gold: { box: "rounded-3xl bg-accent/15 p-6", title: "text-foreground", body: "text-muted-foreground" },
  muted: { box: "rounded-3xl bg-muted p-6", title: "text-foreground", body: "text-muted-foreground" },
  plain: { box: "border-t-2 border-foreground pt-5 md:px-1", title: "text-foreground", body: "text-muted-foreground" },
};

function Cell({
  tone,
  title,
  body,
  className = "",
  children,
}: {
  tone: keyof typeof TONES;
  title: string;
  body: string;
  className?: string;
  children: React.ReactNode;
}) {
  const t = TONES[tone];
  return (
    <div className={`${t.box} ${className}`}>
      <h3 className={`text-lg font-semibold ${t.title}`}>{title}</h3>
      <p className={`mt-1.5 ${t.body}`}>{body}</p>
      {children}
    </div>
  );
}
