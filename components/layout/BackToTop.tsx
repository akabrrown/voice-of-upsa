"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUp } from "lucide-react";

/**
 * Floating Back-to-Top button rendered globally once the visitor scrolls past the initial fold.
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleScrollTop}
          aria-label="Back to top"
          title="Back to top"
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.92 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-6 right-5 sm:bottom-8 sm:right-7 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#0C1729]/95 text-upsa-navy dark:text-upsa-gold shadow-lg backdrop-blur-md hover:bg-upsa-navy hover:text-white dark:hover:bg-upsa-gold dark:hover:text-upsa-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-upsa-gold transition-colors cursor-pointer"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
