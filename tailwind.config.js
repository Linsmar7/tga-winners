/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Archivo"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Archivo"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Chivo Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        sm: '2px',
        DEFAULT: '3px',
        md: '3px',
        lg: '4px',
        xl: '4px',
        '2xl': '6px',
      },
      colors: {
        /* Ardósia Fria (Slate Dark) */
        obsidian: '#0A0E14',
        stage: '#111722',
        panel: '#182130',
        elevated: '#202C40',
        line: '#222E42',
        'line-strong': '#364866',
        'line-control': '#4B6287',
        ink: '#F4F4F6',
        'ink-muted': '#A1ACBE',
        'ink-dim': '#75849C',
        /* Brand Primary: Laranja TGA (#E86A28) */
        gold: {
          200: '#FFB894',
          300: '#FF9B68',
          400: '#FF8447',
          500: '#E86A28',
          600: '#C95419',
          950: '#2C1206',
        },
        /* Secondary (Quero) & Miss: Rose (#D14563) */
        crimson: {
          200: '#FBC0CC',
          300: '#F48CA3',
          400: '#E86481',
          500: '#D14563',
          600: '#C23655',
        },
        /* Semantic Hit & Live SSE: Emerald */
        live: {
          300: '#6EE7A0',
          400: '#34D378',
          500: '#22C55E',
          600: '#16A34A',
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
        stage: 'none',
        float: '0 16px 36px -12px rgba(4, 7, 12, 0.85)',
      },
      keyframes: {
        'broadcast-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'live-ping': {
          '0%': { transform: 'scale(1)', opacity: '0.85' },
          '75%, 100%': { transform: 'scale(2.1)', opacity: '0' },
        },
      },
      animation: {
        'broadcast-in': 'broadcast-in 260ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'live-ping': 'live-ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite',
      },
    },
  },
  plugins: [],
};
