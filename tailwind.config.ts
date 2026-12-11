import type { Config } from "tailwindcss";

/**
 * Every colour is a CSS custom property declared in `app/globals.css` under
 * `:root` (light) and `.dark`, so one token name resolves to the right value in
 * either theme and components need no `dark:` twin. Channel triplets (not hex)
 * so Tailwind's `/opacity` modifiers work: `bg-ink/5`.
 */
const themed = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        /** Recessed page colour behind grouped or floating surfaces. */
        ground: themed("ground"),
        paper: {
          /** Content surface: pages, the score. */
          DEFAULT: themed("paper"),
          /** Anything that floats: sheets, the transport. */
          raised: themed("paper-raised"),
        },
        /** Resting controls: secondary buttons, fields, steppers. */
        fill: themed("fill"),
        /** The selected thumb of a segmented control. */
        segment: themed("segment"),
        ink: {
          DEFAULT: themed("ink"),
          muted: themed("ink-muted"),
        },
        rule: themed("rule"),
        track: themed("track"),
        /** Playing now, or needs attention. Nothing else. */
        accent: {
          DEFAULT: themed("accent"),
          wash: themed("accent-wash"),
        },
        /** A switch that is on. */
        on: themed("on"),
        /** Play-along verdicts: on time, early/late, wrong. */
        mark: {
          mint: themed("mark-mint"),
          yellow: themed("mark-yellow"),
          pink: themed("mark-pink"),
        },
        /** Rhythm-mode highway: one hue per bass string, E to G. */
        string: {
          e: "oklch(var(--string-e) / <alpha-value>)",
          a: "oklch(var(--string-a) / <alpha-value>)",
          d: "oklch(var(--string-d) / <alpha-value>)",
          g: "oklch(var(--string-g) / <alpha-value>)",
        },
      },
      fontFamily: {
        // San Francisco on Apple devices, self-hosted Inter everywhere else.
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "var(--font-inter)",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      borderRadius: {
        /** Fields and keycaps. */
        md: "14px",
        /** Grouped lists. */
        lg: "22px",
        /** Sheets. */
        xl: "34px",
      },
      boxShadow: {
        float: "var(--shadow-float)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
