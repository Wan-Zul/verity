"use client";

import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { EASE_OUT } from "@/components/motion/Reveal";
import { Tablet, MockResume, MockTracker, Phone } from "./Devices";

// The landing's one orchestrated moment: the dashboard on a tablet and the
// tailored resume on a phone, tilted in 3D. They settle flat as the page
// scrolls, and lean slightly toward the pointer on desktop.
export function HeroDevices() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end start"] });
  const scrollTilt = useTransform(scrollYProgress, [0, 0.5], [14, 2]);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-30, -16]), { stiffness: 120, damping: 20 });
  const rxPointer = useSpring(useTransform(py, [-0.5, 0.5], [-4, 4]), { stiffness: 120, damping: 20 });
  const rx = useTransform(() => scrollTilt.get() + rxPointer.get());

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }
  function onLeave() {
    px.set(0);
    py.set(0);
  }

  return (
    <figure className="mt-14 lg:mt-0">
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative mx-auto max-w-[620px] [perspective:1600px]"
      >
        <motion.div
          className="relative [transform-style:preserve-3d]"
          style={reduce ? { rotateX: 8, rotateY: -22 } : { rotateX: rx, rotateY: ry }}
          initial={{ opacity: 0, y: 40, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
        >
          <Tablet className="w-[82%]">
            <MockTracker highlight={0} />
          </Tablet>
          {/* translateZ lives on a plain wrapper: motion owns the inner transform */}
          <div className="absolute -bottom-6 right-0 w-[27%] min-w-[120px] [transform:translateZ(90px)]">
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.35 }}
            >
              <Phone>
                <MockResume />
              </Phone>
            </motion.div>
          </div>
        </motion.div>
        {/* floor shadow grounds the devices */}
        <div
          aria-hidden="true"
          className="mx-auto mt-6 h-6 w-[80%] rounded-[50%] bg-navy/20 blur-xl"
        />
      </div>
      <figcaption className="mt-2 text-center text-sm text-muted-foreground lg:text-left">
        Your job tracker and a tailored resume, built from one profile.
      </figcaption>
    </figure>
  );
}
