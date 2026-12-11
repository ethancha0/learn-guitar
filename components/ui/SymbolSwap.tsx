"use client";

import { AnimatePresence, motion } from "motion/react";

/**
 * Swaps one icon for another the way SF Symbols does: the old one shrinks and
 * blurs away as the new one springs in. Change `id` to trigger it.
 */
export function SymbolSwap({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  return (
    <span className="relative grid place-items-center">
      <AnimatePresence initial={false}>
        <motion.span
          key={id}
          className="grid place-items-center [grid-area:1/1]"
          initial={{ opacity: 0, scale: 0.4, filter: "blur(4px)" }}
          animate={{
            opacity: 1,
            scale: 1,
            filter: "blur(0px)",
            transition: { type: "spring", duration: 0.4, bounce: 0.35 },
          }}
          exit={{
            opacity: 0,
            scale: 0.4,
            filter: "blur(4px)",
            transition: { duration: 0.14 },
          }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
