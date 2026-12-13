/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Barlow Condensed"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Manrope"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: '#070B14',
        stage: '#0D1424',
        panel: '#131D33',
        elevated: '#1B2845',
        line: '#22314F',
        'line-strong': '#334873',
        'line-control': '#506896',
        ink: '#F1F5F9',
        'ink-muted': '#9AA8C2',
        'ink-dim': '#8A9CB8',
        gold: {
          300: '#F9D97E',
          400: '#F5C44F',
          500: '#F2B93B',
          600: '#D69A1E',
          950: '#2A1D04',
        },
        crimson: {
          300: '#FDA4AF',
          400: '#FB7185',
          500: '#F43F5E',
          600: '#E11D48',
        },
        live: {
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
        },
        signal: {
          400: '#60A5FA',
          500: '#3B82F6',
        },
        medal: {
          silver: '#CBD5E6',
          bronze: '#D48A52',
          'bronze-deep': '#8C522B',
        },
      },
      boxShadow: {
        stage: '0 12px 32px -12px rgba(2, 6, 18, 0.72), 0 1px 0 0 rgba(255, 255, 255, 0.03) inset',
        float: '0 20px 44px -16px rgba(2, 6, 18, 0.85)',
      },
      keyframes: {
        'broadcast-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'live-ping': {
          '0%': { transform: 'scale(1)', opacity: '0.85' },
          '75%, 100%': { transform: 'scale(2.1)', opacity: '0' },
        },
      },
      animation: {
        'broadcast-in': 'broadcast-in 320ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'live-ping': 'live-ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite',
      },
    },
  },
  plugins: [],
};
