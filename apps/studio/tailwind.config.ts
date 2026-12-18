import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        visor: {
          bg: '#000000',
          amber: '#c4923a',
          phosphor: '#d4bc8a',
          red: '#b84a38',
          ice: '#6a9098',
          dim: '#5a5348',
          faint: '#2a2824',
        },
      },
      fontFamily: {
        brand: ['var(--font-brand)', 'ui-monospace', 'monospace'],
        sans: ['var(--font-ui)', 'ui-monospace', 'monospace'],
        mono: ['var(--font-ui)', 'ui-monospace', 'monospace'],
      },
      animation: {
        'visor-blink': 'visor-blink 1.1s step-end infinite',
        'visor-flicker': 'visor-flicker 5s linear infinite',
      },
      keyframes: {
        'visor-blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        'visor-flicker': {
          '0%, 100%': { opacity: '1' },
          '93%': { opacity: '1' },
          '94%': { opacity: '0.92' },
          '95%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

export default config;