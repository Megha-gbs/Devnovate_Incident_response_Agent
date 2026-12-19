import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'brand-base': '#0f0f10',
        'brand-bg': '#141415',
        'brand-surface': '#19191b',
        'brand-surface-2': '#232325',
        'brand-surface-3': '#2b2b2e',
        'brand-border': 'rgba(237, 237, 237, 0.08)',
        'brand-border-light': 'rgba(237, 237, 237, 0.14)',
        'brand-border-subtle': 'rgba(237, 237, 237, 0.06)',
        'brand-accent': '#e5a93c',
        'brand-accent-hover': '#f0b84f',
        'brand-accent-muted': 'rgba(229, 169, 60, 0.12)',
        'brand-muted': '#85858b',
        'brand-secondary': '#a1a1a6',
        primary: '#ededed',
        secondary: '#a1a1a6',
        'severity-p1': '#e5484d',
        'severity-p2': '#e07a38',
        'severity-p3': '#d9a441',
        'severity-p4': '#85858b',
        'status-investigating': '#e5a93c',
        'status-resolved': '#4cc38a',
        'status-failed': '#e5484d',
        'status-pending': '#85858b',
        'sim-high': '#4cc38a',
        'sim-medium': '#d9a441',
        'sim-low': '#85858b',
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        panel: '16px',
        card: '12px',
        control: '8px',
        tag: '4px',
      },
      transitionTimingFunction: {
        ops: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
