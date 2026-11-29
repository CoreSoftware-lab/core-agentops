/**
 * AgentOps Monitor — Design System Tokens
 * Single source of truth for colors, spacing, typography, motion, and semantics.
 * All components consume these tokens. Never hardcode values.
 */

// ============================================================================
// COLOR PALETTE (OKLCH)
// ============================================================================

export const colors = {
  // Brand
  brand: {
    50: "oklch(0.985 0.015 250)",
    100: "oklch(0.95 0.03 250)",
    200: "oklch(0.88 0.06 250)",
    300: "oklch(0.78 0.1 250)",
    400: "oklch(0.65 0.15 250)",
    500: "oklch(0.55 0.18 250)", // Primary brand
    600: "oklch(0.48 0.16 250)",
    700: "oklch(0.4 0.14 250)",
    800: "oklch(0.32 0.12 250)",
    900: "oklch(0.25 0.1 250)",
    950: "oklch(0.18 0.08 250)",
  },

  // Status semantics — color = meaning, never decoration
  status: {
    running: "oklch(0.72 0.15 85)", // Amber — in progress
    success: "oklch(0.6 0.15 150)", // Green — completed ok
    error: "oklch(0.58 0.22 25)", // Red — failed
    warning: "oklch(0.75 0.14 75)", // Amber — warning
    pending: "oklch(0.65 0.08 250)", // Blue — queued
    cancelled: "oklch(0.5 0 0)", // Neutral — cancelled
  },

  // Category semantics for waterfall
  category: {
    model: "oklch(0.55 0.18 250)", // Blue — LLM calls
    tool: "oklch(0.72 0.15 85)", // Amber — tool calls
    step: "oklch(0.45 0.12 180)", // Teal — agent steps
    chain: "oklch(0.55 0.15 300)", // Purple — chain/orchestration
    guardrail: "oklch(0.6 0.15 30)", // Red-orange — guardrails
  },

  // Charts (categorical, colorblind-safe)
  chart: {
    1: "oklch(0.55 0.18 250)", // Blue
    2: "oklch(0.6 0.15 150)", // Green
    3: "oklch(0.72 0.15 85)", // Amber
    4: "oklch(0.58 0.22 25)", // Red
    5: "oklch(0.55 0.15 300)", // Purple
    6: "oklch(0.65 0.12 180)", // Teal
    7: "oklch(0.6 0.15 30)", // Orange
    8: "oklch(0.5 0.12 0)", // Rose
  },

  // Cost encoding (sequential)
  cost: {
    low: "oklch(0.6 0.15 150)",
    medium: "oklch(0.72 0.15 85)",
    high: "oklch(0.58 0.22 25)",
    critical: "oklch(0.45 0.2 25)",
  },
} as const;

// ============================================================================
// SPACING SCALE (4px base)
// ============================================================================

export const spacing = {
  0: "0",
  1: "0.25rem", // 4px
  2: "0.5rem", // 8px
  3: "0.75rem", // 12px
  4: "1rem", // 16px
  5: "1.25rem", // 20px
  6: "1.5rem", // 24px
  8: "2rem", // 32px
  10: "2.5rem", // 40px
  12: "3rem", // 48px
  16: "4rem", // 64px
  20: "5rem", // 80px
  24: "6rem", // 96px,
} as const;

// ============================================================================
// TYPOGRAPHY
// ============================================================================

export const typography = {
  fontFamily: {
    sans: "var(--font-sans)", // Geist
    mono: "var(--font-mono)", // Geist Mono
    heading: "var(--font-heading)",
  },
  fontSize: {
    xs: ["0.75rem", { lineHeight: "1rem" }], // 12px
    sm: ["0.875rem", { lineHeight: "1.25rem" }], // 14px
    base: ["1rem", { lineHeight: "1.5rem" }], // 16px
    lg: ["1.125rem", { lineHeight: "1.75rem" }], // 18px
    xl: ["1.25rem", { lineHeight: "1.75rem" }], // 20px
    "2xl": ["1.5rem", { lineHeight: "2rem" }], // 24px
    "3xl": ["1.875rem", { lineHeight: "2.25rem" }], // 30px
    "4xl": ["2.25rem", { lineHeight: "2.5rem" }], // 36px
  },
  fontWeight: {
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },
  letterSpacing: {
    tight: "-0.02em",
    normal: "0",
    wide: "0.02em",
  },
} as const;

// ============================================================================
// BORDER RADIUS
// ============================================================================

export const radius = {
  none: "0",
  sm: "calc(var(--radius) * 0.6)", // ~4px
  md: "calc(var(--radius) * 0.8)", // ~5px
  lg: "var(--radius)", // ~6px (default)
  xl: "calc(var(--radius) * 1.4)", // ~9px
  "2xl": "calc(var(--radius) * 1.8)", // ~11px
  full: "9999px",
} as const;

// ============================================================================
// SHADOWS / ELEVATION
// ============================================================================

export const shadows = {
  none: "none",
  xs: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
  sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
  md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
  inner: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",
  // Focus ring
  focus: "0 0 0 2px var(--ring)",
} as const;

// ============================================================================
// MOTION / ANIMATION
// ============================================================================

export const motion = {
  duration: {
    instant: "0ms",
    fast: "100ms",
    normal: "150ms",
    slow: "250ms",
    slower: "350ms",
  },
  easing: {
    linear: "linear",
    easeIn: "cubic-bezier(0.4, 0, 1, 1)",
    easeOut: "cubic-bezier(0, 0, 0.2, 1)",
    easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)",
    // Spring-like for interactive elements
    spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
  },
  // Stagger for lists
  stagger: {
    base: "50ms",
    max: "300ms",
  },
} as const;

// ============================================================================
// Z-INDEX LAYERS
// ============================================================================

export const zIndex = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  modalBackdrop: 40,
  modal: 50,
  popover: 60,
  tooltip: 70,
  toast: 80,
} as const;

// ============================================================================
// BREAKPOINTS
// ============================================================================

export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
  // Design widths
  designCompact: "1440px",
  designWide: "1920px",
} as const;

// ============================================================================
// DATA FORMATTING
// ============================================================================

export const formatting = {
  // Token formatting: 1.2k, 1.2M
  tokens: (n: number): string => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
    return n.toString();
  },
  // Cost formatting: $0.0012, $12.34
  cost: (n: number): string => {
    if (n < 0.001) return `$${n.toFixed(6)}`;
    if (n < 0.01) return `$${n.toFixed(5)}`;
    if (n < 1) return `$${n.toFixed(4)}`;
    return `$${n.toFixed(2)}`;
  },
  // Duration formatting: 12ms, 1.2s, 1.2m
  duration: (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
    if (ms < 3_600_000) return `${(ms / 60_000).toFixed(1)}m`;
    return `${(ms / 3_600_000).toFixed(1)}h`;
  },
  // Relative time: "2m ago", "3h ago", "Jan 15"
  relativeTime: (date: Date | string): string => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60_000);
    const hours = Math.floor(diff / 3_600_000);
    const days = Math.floor(diff / 86_400_000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  },
  // Latency percentiles
  latency: (ms: number): string => formatting.duration(ms),
} as const;

// ============================================================================
// COMPONENT VARIANTS (CVA recipes)
// ============================================================================

export const variants = {
  // Status badge variants
  statusBadge: {
    running: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    success: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    error: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    warning: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    pending: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
  },
  // Category dot for waterfall
  categoryDot: {
    model: "bg-blue-500",
    tool: "bg-amber-500",
    step: "bg-teal-500",
    chain: "bg-purple-500",
    guardrail: "bg-orange-500",
  },
  // Waterfall bar colors
  waterfallBar: {
    model: "bg-blue-500/80 hover:bg-blue-500",
    tool: "bg-amber-500/80 hover:bg-amber-500",
    step: "bg-teal-500/80 hover:bg-teal-500",
    chain: "bg-purple-500/80 hover:bg-purple-500",
    guardrail: "bg-orange-500/80 hover:bg-orange-500",
  },
} as const;

// ============================================================================
// EXPORT ALL
// ============================================================================

export const designTokens = {
  colors,
  spacing,
  typography,
  radius,
  shadows,
  motion,
  zIndex,
  breakpoints,
  formatting,
  variants,
} as const;

export type DesignTokens = typeof designTokens;

// Re-export formatting functions for convenience
export const formatDuration = formatting.duration;
export const formatRelativeTime = formatting.relativeTime;
export const formatCost = formatting.cost;
export const formatTokens = formatting.tokens;
export const formatLatency = formatting.latency;