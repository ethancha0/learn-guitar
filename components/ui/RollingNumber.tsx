"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";

/** A value that rolls up when it rises and down when it falls. */
export function RollingNumber({
  value,
  format = String,
}: {
  value: number;
  format?: (value: number) => string;
}) {
  const previous = useRef(value);
  const direction = value >= previous.current ? 1 : -1;
  useEffect(() => {
    previous.current = value;
  }, [value]);

  return (
    <span className="relative inline-grid justify-items-center overflow-hidden">
      <AnimatePresence initial={false} custom={direction}>
        <motion.span
          key={value}
          className="[grid-area:1/1]"
          custom={direction}
          variants={{
            enter: (d: number) => ({ y: `${d * 70}%`, opacity: 0 }),
            rest: { y: "0%", opacity: 1 },
            leave: (d: number) => ({ y: `${d * -70}%`, opacity: 0 }),
          }}
          initial="enter"
          animate="rest"
          exit="leave"
          transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
        >
          {format(value)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
