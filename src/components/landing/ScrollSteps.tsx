"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ImageUp } from "lucide-react";
import { EASE_OUT } from "@/components/motion/Reveal";
import { Tablet, MockTracker } from "./Devices";

type Step = { title: string; body: string };

// How it works: the steps scroll past a sticky tablet whose screen follows
// along. On small screens the tablet is hidden and the steps read as a list.
export function ScrollSteps({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(0);
  const screens = [<ProfileScreen key="p" />, <JobScreen key="j" />, <MockTracker key="t" highlight={0} />];

  return (
    <div className="mt-10 lg:grid lg:grid-cols-[1fr_1.25fr] lg:gap-16">
      <ol className="space-y-8 lg:space-y-0">
        {steps.map((s, i) => (
          <motion.li
            key={s.title}
            onViewportEnter={() => setActive(i)}
            viewport={{ amount: 0.6 }}
            className="lg:flex lg:min-h-[60vh] lg:items-center"
          >
            <div
              className={`border-l-[3px] pl-5 transition-colors duration-300 ${
                active === i ? "border-accent" : "border-border lg:opacity-60"
              }`}
            >
              <h3 className="text-xl font-semibold text-foreground">
                <span className="tabular text-muted-foreground">{i + 1}.</span> {s.title}
              </h3>
              <p className="mt-2 max-w-md text-muted-foreground">{s.body}</p>
            </div>
          </motion.li>
        ))}
      </ol>
      <div className="hidden lg:block">
        <div className="sticky top-[20vh]">
          <Tablet>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                className="h-full"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
              >
                {screens[active]}
              </motion.div>
            </AnimatePresence>
          </Tablet>
        </div>
      </div>
    </div>
  );
}

function ProfileScreen() {
  const items = [
    ["Backend Developer Intern", "FinTech Solutions, 2025"],
    ["Peer Tutor", "UM Programming Club, 2023 – 2024"],
    ["Final year project", "Rice grain classifier, 2025"],
  ];
  return (
    <div className="h-full p-4 text-[11px] text-foreground">
      <p className="text-[14px] font-bold">Your profile</p>
      <p className="text-muted-foreground">Filled in from your old resume. Check and add results.</p>
      <div className="mt-3 space-y-2">
        {items.map(([t, s]) => (
          <div key={t} className="flex items-center justify-between rounded border border-border bg-surface px-3 py-2">
            <div>
              <p className="font-semibold">{t}</p>
              <p className="text-muted-foreground">{s}</p>
            </div>
            <Check size={14} className="text-accent-ink" />
          </div>
        ))}
      </div>
    </div>
  );
}

function JobScreen() {
  return (
    <div className="grid h-full grid-cols-2 gap-3 p-4 text-[11px] text-foreground">
      <div className="flex flex-col items-center justify-center rounded border-2 border-dashed border-border bg-surface text-muted-foreground">
        <ImageUp size={22} />
        <p className="mt-1">jobstreet-ad.png</p>
      </div>
      <div>
        <p className="text-[14px] font-bold">Backend Engineer (Graduate)</p>
        <p className="text-muted-foreground">PayNex Sdn Bhd, Kuala Lumpur</p>
        <p className="mt-3 font-semibold">They ask for</p>
        <ul className="mt-1 space-y-1">
          {["Node.js or Python", "REST API design", "Automated testing", "Message queues"].map((r, i) => (
            <li key={r} className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${i === 3 ? "bg-warning" : "bg-accent"}`} />
              {r}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
