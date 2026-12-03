"use client";

import { MotionConfig } from "motion/react";
import { ReactNode } from "react";

// Every animation honours the OS "reduce motion" setting.
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
