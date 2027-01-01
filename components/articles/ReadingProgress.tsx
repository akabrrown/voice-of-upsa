"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

/**
 * Scroll-linked editorial hairline reading indicator pinned to the top viewport edge.
 * Uses GPU-composited `scaleX` transform and disables spring smoothing under reduced motion.
 */
export function ReadingProgress() {
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[60] h-[3px] pointer-events-none bg-transparent"
    >
      <motion.div
        className="h-full w-full origin-left bg-upsa-gold"
        style={{ scaleX: shouldReduceMotion ? scrollYProgress : smoothProgress }}
      />
    </div>
  );
}
