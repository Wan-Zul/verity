"use client";

import { motion } from "motion/react";
import { FileCheck2 } from "lucide-react";
import { EASE_OUT } from "@/components/motion/Reveal";

// The landing's one orchestrated moment: the sample resume assembles line by
// line, each bullet arriving with its source, then the honest "Missing" note.
export function HeroSheet({ bullets }: { bullets: { text: string; source: string }[] }) {
  const item = (i: number) => ({
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, ease: EASE_OUT, delay: 0.25 + i * 0.14 },
  });
  return (
    <figure className="mt-12 lg:mt-0">
      <motion.div
        className="paper rounded-md border border-border bg-surface p-6 shadow-paper sm:p-8"
        initial={{ opacity: 0, y: 20, rotate: -0.6 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-bold text-foreground">Nurul Iman binti Ahmad</p>
            <p className="mt-1 text-sm text-muted-foreground">Backend Engineer (Graduate Programme), PayNex Sdn Bhd</p>
          </div>
          <span className="chip chip-muted shrink-0">Sample</span>
        </div>
        <ul className="mt-4 space-y-4">
          {bullets.map((b, i) => (
            <motion.li key={b.text} className="border-l-[3px] border-foreground pl-4" {...item(i)}>
              <p className="text-foreground">{b.text}</p>
              <p className="source-line">
                <FileCheck2 size={14} aria-hidden="true" /> From: {b.source}
              </p>
            </motion.li>
          ))}
        </ul>
        <motion.div
          className="mt-6 rounded-lg border border-dashed border-warning/70 bg-warning-bg px-4 py-3"
          {...item(bullets.length + 0.5)}
        >
          <p className="text-sm text-foreground">
            <span className="font-semibold text-warning">Missing:</span> message queues (RabbitMQ, Kafka). Not in your
            profile, so Verity won&rsquo;t claim it.
          </p>
        </motion.div>
      </motion.div>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        A sample tailored resume. Each bullet shows where it came from.
      </figcaption>
    </figure>
  );
}
