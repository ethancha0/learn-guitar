"use client";

import { useEffect } from "react";

/** Long enough that a quick tap still reads as a press. */
const MIN_PRESS_MS = 130;
/** Roughly how far a control grows on each press, whatever its size. */
const GROW_PX = 7;
const MAX_SCALE = 1.16;
/** Furthest a held control leans after the pointer. */
const LEAN_PX = 7;

const TARGETS = ".press, [role='switch']";

/**
 * Drives the `.press` styles in globals.css for every control at once, so links,
 * Radix triggers and plain buttons all respond the same way. Mounted once.
 */
export function PressFeedback() {
  useEffect(() => {
    let el: HTMLElement | null = null;
    let start = { x: 0, y: 0, at: 0, scale: 1 };

    function down(e: PointerEvent) {
      if (e.button !== 0 || !(e.target instanceof Element)) return;
      const target = e.target.closest<HTMLElement>(TARGETS);
      if (!target || target.matches(":disabled")) return;
      release();
      const box = target.getBoundingClientRect();
      const scale = Math.min(
        MAX_SCALE,
        1 + GROW_PX / Math.max(1, Math.max(box.width, box.height)),
      );
      el = target;
      start = { x: e.clientX, y: e.clientY, at: performance.now(), scale };
      const set = (name: string, value: string) =>
        target.style.setProperty(name, value);
      set("--press-x", `${e.clientX - box.left}px`);
      set("--press-y", `${e.clientY - box.top}px`);
      set("--press-dx", "0px");
      set("--press-dy", "0px");
      set("--press-scale", `${scale}`);
      target.dataset.pressed = "";
    }

    function move(e: PointerEvent) {
      if (!el) return;
      const lean = (d: number) => LEAN_PX * Math.tanh(d / 70);
      const dx = lean(e.clientX - start.x);
      const dy = lean(e.clientY - start.y);
      el.style.setProperty("--press-dx", `${dx}px`);
      el.style.setProperty("--press-dy", `${dy}px`);
      // Stretches along the drag and thins across it.
      const stretch = (Math.abs(dx) - Math.abs(dy)) * 0.006;
      el.style.setProperty(
        "--press-scale",
        `${start.scale + stretch} ${start.scale - stretch}`,
      );
    }

    function release() {
      const target = el;
      if (!target) return;
      el = null;
      const held = performance.now() - start.at;
      const startedAt = start.at;
      setTimeout(
        () => {
          // A second press on the same control may have begun meanwhile.
          if (el === target && start.at !== startedAt) return;
          delete target.dataset.pressed;
        },
        Math.max(0, MIN_PRESS_MS - held),
      );
    }

    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
    };
  }, []);

  return null;
}
