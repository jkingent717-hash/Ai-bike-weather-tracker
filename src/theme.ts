export interface AccentTheme {
  key: "emerald" | "violet" | "sky" | "amber" | "rose";
  name: string;
  bg: string;
  bgHover: string;
  text: string;
  textHover: string;
  border: string;
  borderFocus: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  gradientFrom: string;
  accentClass: string;
  secondaryText: string;
  ring: string;
}

export const ACCENT_THEMES: Record<string, AccentTheme> = {
  emerald: {
    key: "emerald",
    name: "Classic Emerald",
    bg: "bg-emerald-500",
    bgHover: "hover:bg-emerald-600",
    text: "text-emerald-500 dark:text-emerald-400",
    textHover: "hover:text-emerald-500",
    border: "border-emerald-500/20",
    borderFocus: "focus-within:border-emerald-500/50",
    badgeBg: "bg-emerald-500/10",
    badgeText: "text-emerald-600 dark:text-emerald-400",
    badgeBorder: "border border-emerald-500/20",
    gradientFrom: "from-emerald-500/15",
    accentClass: "accent-emerald-500",
    secondaryText: "text-emerald-700 dark:text-emerald-300",
    ring: "ring-emerald-500",
  },
  violet: {
    key: "violet",
    name: "Aero Violet",
    bg: "bg-purple-600",
    bgHover: "hover:bg-purple-700",
    text: "text-purple-650 dark:text-purple-400",
    textHover: "hover:text-purple-600",
    border: "border-purple-500/20",
    borderFocus: "focus-within:border-purple-500/50",
    badgeBg: "bg-purple-500/10",
    badgeText: "text-purple-600 dark:text-purple-400",
    badgeBorder: "border border-purple-500/20",
    gradientFrom: "from-purple-500/15",
    accentClass: "accent-purple-600",
    secondaryText: "text-purple-700 dark:text-purple-300",
    ring: "ring-purple-600",
  },
  sky: {
    key: "sky",
    name: "Ocean Sky",
    bg: "bg-sky-500",
    bgHover: "hover:bg-sky-600",
    text: "text-sky-500 dark:text-sky-450",
    textHover: "hover:text-sky-500",
    border: "border-sky-500/20",
    borderFocus: "focus-within:border-sky-500/50",
    badgeBg: "bg-sky-500/10",
    badgeText: "text-sky-600 dark:text-sky-400",
    badgeBorder: "border border-sky-500/20",
    gradientFrom: "from-sky-500/15",
    accentClass: "accent-sky-500",
    secondaryText: "text-sky-700 dark:text-sky-305",
    ring: "ring-sky-500",
  },
  amber: {
    key: "amber",
    name: "Sunset Amber",
    bg: "bg-amber-500",
    bgHover: "hover:bg-amber-600",
    text: "text-amber-500 dark:text-amber-400",
    textHover: "hover:text-amber-500",
    border: "border-amber-500/20",
    borderFocus: "focus-within:border-amber-500/50",
    badgeBg: "bg-amber-500/10",
    badgeText: "text-amber-600 dark:text-amber-400",
    badgeBorder: "border border-amber-500/20",
    gradientFrom: "from-amber-500/15",
    accentClass: "accent-amber-500",
    secondaryText: "text-amber-700 dark:text-amber-300",
    ring: "ring-amber-500",
  },
  rose: {
    key: "rose",
    name: "Redline Rose",
    bg: "bg-rose-500",
    bgHover: "hover:bg-rose-600",
    text: "text-rose-500 dark:text-rose-450",
    textHover: "hover:text-rose-500",
    border: "border-rose-500/20",
    borderFocus: "focus-within:border-rose-500/50",
    badgeBg: "bg-rose-500/10",
    badgeText: "text-rose-605 dark:text-rose-400",
    badgeBorder: "border border-rose-500/20",
    gradientFrom: "from-rose-500/15",
    accentClass: "accent-rose-500",
    secondaryText: "text-rose-700 dark:text-rose-300",
    ring: "ring-rose-500",
  },
};
