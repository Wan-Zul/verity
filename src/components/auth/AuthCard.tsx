"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/components/motion/Reveal";
import { homeFor } from "@/lib/auth-shared";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";

type Mode = "login" | "signup";

const COPY: Record<Mode, { label: string; title: string; intro: string; docTitle: string }> = {
  login: {
    label: "Log in",
    title: "Welcome back",
    intro: "Log in to tailor your resume and track your applications.",
    docTitle: "Log in to Verity",
  },
  signup: {
    label: "Sign up",
    title: "Create your profile",
    intro: "Tell your story once. Verity tailors it to every job, honestly.",
    docTitle: "Sign up for Verity",
  },
};

// Login and sign-up as one card that turns over when you switch. The URL
// follows along (/login or /signup) so a refresh lands on the same side.
// Only the shown form is mounted, so ids and autofill never clash.
export function AuthCard({ initial }: { initial: Mode }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>(initial);
  const switched = useRef(false);
  const faceRef = useRef<HTMLDivElement>(null);

  // Already signed in: skip the form.
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => d.user && router.replace(homeFor(d.user)))
      .catch(() => {});
  }, [router]);

  function go(next: Mode) {
    if (next === mode) return;
    switched.current = true;
    setMode(next);
    window.history.replaceState(window.history.state, "", `/${next}${window.location.search}`);
    document.title = COPY[next].docTitle;
  }

  const half = { duration: reduce ? 0.15 : 0.28, ease: EASE_OUT };
  const turn = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { rotateY: -90, opacity: 0.6 }, animate: { rotateY: 0, opacity: 1 }, exit: { rotateY: 90, opacity: 0.6 } };

  return (
    <div className="[perspective:1400px]">
      {/* The whole card turns: the old side spins away edge-on, the new side spins in */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mode}
          ref={faceRef}
          {...turn}
          transition={half}
          onAnimationComplete={() => {
            // After a switch, put the cursor in the first field of the new form.
            if (switched.current) faceRef.current?.querySelector<HTMLInputElement>("form input")?.focus();
          }}
          className="card-surface p-6 sm:p-8"
        >
          <div className="grid grid-cols-2 rounded-lg bg-muted p-1" role="group" aria-label="Log in or sign up">
            {(Object.keys(COPY) as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => go(m)}
                aria-pressed={mode === m}
                className={`focus-ring min-h-[40px] rounded-md text-sm font-semibold transition-colors ${
                  mode === m ? "bg-primary text-on-primary shadow-soft" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {COPY[m].label}
              </button>
            ))}
          </div>
          <h1 className="mt-6 text-2xl font-bold text-foreground">{COPY[mode].title}</h1>
          <p className="mt-2 text-muted-foreground">{COPY[mode].intro}</p>
          {mode === "login" ? <LoginForm onSwitch={() => go("signup")} /> : <SignupForm onSwitch={() => go("login")} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
