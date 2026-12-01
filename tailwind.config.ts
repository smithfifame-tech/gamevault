import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  safelist: ['tone-ok', 'tone-warn', 'tone-bad', 'tone-info'],
  theme: {
    extend: {
      colors: {
        ink: '#08090D',
        panel: '#11141B',
        panel2: '#171B24',
        line: 'rgba(255,255,255,0.08)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        muted: '#9AA3B2',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgb(var(--accent) / 0.35), 0 10px 40px -10px rgb(var(--accent) / 0.55)',
        card: '0 20px 50px -20px rgba(0,0,0,0.8)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(18px)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        pulseglow: { '0%,100%': { opacity: '0.55' }, '50%': { opacity: '1' } },
      },
      animation: {
        rise: 'rise .7s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 2.4s linear infinite',
        pulseglow: 'pulseglow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
