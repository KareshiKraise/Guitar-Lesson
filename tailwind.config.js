/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          base: '#0b0d10',
          panel: '#12161b',
          raised: '#171c22',
          line: '#1f262e',
        },
        ink: {
          DEFAULT: '#e7ecf2',
          dim: '#9aa4ad',
          mute: '#5e6770',
        },
        accent: {
          DEFAULT: '#7cc4ff',
          glow: '#5aa6e8',
        },
        ok: '#7ee2a8',
        bad: '#ff7a7a',
        warn: '#ffd27a',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(124,196,255,0.35), 0 0 24px rgba(124,196,255,0.25)',
      },
    },
  },
  plugins: [],
};
