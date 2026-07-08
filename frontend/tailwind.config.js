/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        bg: {
          0: '#05060A',
          1: '#0B0F17',
          2: '#111827',
          3: '#182033',
        },
        line: {
          0: 'rgba(255,255,255,0.08)',
          1: 'rgba(255,255,255,0.14)',
        },
        text: {
          0: '#F4F7FB',
          1: '#B7C0D1',
          2: '#7F8AA3',
        },
        accent: {
          0: '#7CFF6B',
          1: '#45E0FF',
          2: '#A8B2FF',
        },
        semantic: {
          success: '#51E29A',
          warning: '#FFCB66',
          danger: '#FF6B6B',
        },
      },
      spacing: {
        18: '4.5rem',
        22: '5.5rem',
        26: '6.5rem',
        30: '7.5rem',
        34: '8.5rem',
      },
      borderRadius: {
        'ui-sm': '12px',
        'ui-md': '16px',
        'ui-lg': '24px',
      },
      boxShadow: {
        'ui-card': '0 1px 0 rgba(255,255,255,0.06), 0 18px 50px rgba(0,0,0,0.45)',
        'ui-card-strong': '0 1px 0 rgba(255,255,255,0.08), 0 22px 70px rgba(0,0,0,0.60)',
        'ui-button': '0 10px 30px rgba(0,0,0,0.35)',
        'ui-glow': '0 0 0 1px rgba(124,255,107,0.28), 0 0 24px rgba(124,255,107,0.18)',
      },
      maxWidth: {
        content: '72rem',
      },
      letterSpacing: {
        tighter: '-0.04em',
        tighter2: '-0.06em',
      },
      screens: {
        xs: '375px',
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
      transitionTimingFunction: {
        'ui-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'ui-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      transitionDuration: {
        120: '120ms',
        180: '180ms',
        240: '240ms',
        320: '320ms',
      },
    },
  },
  plugins: [],
}

