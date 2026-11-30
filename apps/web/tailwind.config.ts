import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', "system-ui", "sans-serif"],
        serif: ['"Fraunces Variable"', "Georgia", "serif"],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        card: "hsl(var(--card))",
        border: "hsl(var(--border))",
        primary: "hsl(var(--primary))",
        "primary-foreground": "hsl(var(--primary-foreground))",
        "primary-soft": "hsl(var(--primary-soft))",
        "primary-soft-foreground": "hsl(var(--primary-soft-foreground))",
        olive: "hsl(var(--olive))",
        "olive-soft": "hsl(var(--olive-soft))",
        "olive-soft-foreground": "hsl(var(--olive-soft-foreground))",
        destructive: "hsl(var(--destructive))",
      },
      borderRadius: { btn: "12px", card: "16px", pill: "999px" },
      minHeight: { touch: "44px", btn: "48px" },
    },
  },
  plugins: [animate],
} satisfies Config;
