"use client";

import { useState } from "react";
import { motion, useDragControls } from "motion/react";
import { X } from "lucide-react";
import { Button } from "./Button";

const SPRING = { type: "spring", duration: 0.45, bounce: 0.18 } as const;

/**
 * A floating glass inspector: beside the content on desktop, a draggable bottom
 * sheet on phones. Render it inside `AnimatePresence` so it can leave.
 */
export function Panel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  // Only ever mounted by a click, so `window` is there; reading it now rather
  // than in an effect keeps the entrance from starting on the wrong axis.
  const [sheet] = useState(
    () => window.matchMedia("(max-width: 767px)").matches,
  );
  const drag = useDragControls();
  const hidden = sheet
    ? { y: "110%" }
    : { x: 40, opacity: 0, scale: 0.96, filter: "blur(6px)" };

  return (
    <>
      {/* Tap outside to close, phone only. */}
      <motion.div
        className="fixed inset-0 z-30 bg-black/25 md:hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden
      />
      <motion.aside
        aria-label={title}
        initial={hidden}
        animate={
          sheet ? { y: 0 } : { x: 0, opacity: 1, scale: 1, filter: "blur(0px)" }
        }
        exit={{
          ...hidden,
          transition: { duration: sheet ? 0.25 : 0.16, ease: "easeIn" },
        }}
        transition={SPRING}
        drag={sheet ? "y" : false}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 1 }}
        onDragEnd={(_, { offset, velocity }) => {
          if (offset.y > 120 || velocity.y > 500) onClose();
        }}
        className="glass glass-thick !fixed inset-x-2 bottom-2 z-40 flex max-h-[80dvh] origin-right flex-col overflow-hidden rounded-xl md:!relative md:inset-auto md:z-20 md:my-3 md:mr-3 md:max-h-none md:w-[344px] md:shrink-0"
      >
        <div
          className="shrink-0 touch-none px-5 pb-2 pt-2 md:touch-auto md:pt-4"
          onPointerDown={(e) => sheet && drag.start(e)}
        >
          <span
            aria-hidden
            className="mx-auto mb-1 block h-[5px] w-9 rounded-full bg-ink/20 md:hidden"
          />
          <div className="flex h-11 items-center justify-between">
            <h2 className="text-xl font-bold tracking-[-0.02em]">{title}</h2>
            <Button
              variant="secondary"
              size="icon"
              aria-label={`Close ${title.toLowerCase()}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onClose}
              className="-mr-1"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </Button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </motion.aside>
    </>
  );
}
