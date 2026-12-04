"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { RefreshCw } from "lucide-react";
import { EASE_OUT } from "@/components/motion/Reveal";
import { SourcedBullet } from "./Devices";

const pairs = [
  {
    before:
      "Backend intern at FinTech Solutions. Wrote the Node.js endpoints for the reconciliation tool (14 of them). Ops went from about 3 hours of manual matching to 20 minutes a day.",
    after:
      "Built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual matching work from 3 hours to 20 minutes daily.",
    source: "Backend Developer Intern",
  },
  {
    before:
      "Also did the testing at the same internship. Wrote 96 integration tests in pytest. The pipeline used to pass about 78% of runs, after that it was 99%.",
    after: "Wrote 96 integration tests with pytest, raising the service's pipeline pass rate from 78% to 99%.",
    source: "Backend Developer Intern",
  },
  {
    before:
      "Tutored first years in Java and data structures every week at the programming club, around 30 students. 87% of the ones who came regularly passed with credit.",
    after:
      "Tutored 30+ first-year students weekly in Java and data structures; 87% of regular attendees passed with credit.",
    source: "Peer Tutor, UM Programming Club",
  },
];

// Each card turns over to show the resume line written from the profile note.
export function BeforeAfter() {
  return (
    <div>
      <ul className="grid gap-5 md:grid-cols-3">
        {pairs.map((p) => (
          <li key={p.after}>
            <FlipCard {...p} />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">Tap a card to flip it. Same facts, nothing added.</p>
    </div>
  );
}

function FlipCard({ before, after, source }: { before: string; after: string; source: string }) {
  const [flipped, setFlipped] = useState(false);
  const reduce = useReducedMotion();
  const transition = { duration: reduce ? 0.2 : 0.6, ease: EASE_OUT };
  // Both faces share one grid cell, so the card is as tall as the taller face.
  const face = "col-start-1 row-start-1 flex flex-col rounded-2xl p-6 [backface-visibility:hidden]";

  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      aria-pressed={flipped}
      aria-label={flipped ? "Showing the resume line. Flip back to the profile note" : "Showing the profile note. Flip to see the resume line"}
      className="focus-ring block h-full w-full cursor-pointer rounded-2xl text-left [perspective:1200px]"
    >
      <motion.div
        className="grid h-full [transform-style:preserve-3d]"
        animate={reduce ? undefined : { rotateY: flipped ? 180 : 0 }}
        transition={transition}
      >
        <motion.div
          className={`${face} border border-border bg-muted`}
          animate={reduce ? { opacity: flipped ? 0 : 1 } : undefined}
          transition={transition}
        >
          <p className="text-sm font-semibold text-muted-foreground">You write in your profile</p>
          <p className="mt-3 flex-1 text-muted-foreground">{before}</p>
          <p className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-accent-ink">
            <RefreshCw size={14} aria-hidden="true" /> Flip to see the resume line
          </p>
        </motion.div>
        <motion.div
          className={`${face} paper border border-border bg-surface shadow-paper`}
          style={{ transform: reduce ? "none" : "rotateY(180deg)" }}
          initial={false}
          animate={reduce ? { opacity: flipped ? 1 : 0 } : undefined}
          transition={transition}
        >
          <p className="text-sm font-semibold text-muted-foreground">Verity puts on your resume</p>
          <div className="mt-3 flex-1">
            <SourcedBullet text={after} source={source} />
          </div>
          <p className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <RefreshCw size={14} aria-hidden="true" /> Flip back
          </p>
        </motion.div>
      </motion.div>
    </button>
  );
}
