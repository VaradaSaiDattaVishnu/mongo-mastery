/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        mongo: {
          green: '#00684A',
          bright: '#13AA52',
          neon: '#00ED64',
        },
        forge: {
          bg: '#0F1C24',
          surface: '#1C2D38',
          elevated: '#243442',
          card: '#2A3F4D',
          border: '#344E5E',
          'border-bright': '#4A6B7A',
        },
        ink: {
          primary: '#E8EDDF',
          secondary: '#8C9BAA',
          tertiary: '#5E7282',
          muted: '#3D5566',
        },
        accent: {
          success: '#00ED64',
          warning: '#FFC010',
          danger: '#CF4520',
          info: '#3B82F6',
        },
        code: {
          bg: '#1A1A2E',
          line: '#252540',
          keyword: '#C792EA',
          string: '#C3E88D',
          number: '#F78C6C',
          operator: '#89DDFF',
          field: '#82AAFF',
          comment: '#546E7A',
        },
      },
      fontFamily: {
        ui: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'body': ['1rem', { lineHeight: '1.6' }],
        'body-lg': ['1.125rem', { lineHeight: '1.6' }],
        'caption': ['0.8125rem', { lineHeight: '1.5' }],
        'small': ['0.875rem', { lineHeight: '1.5' }],
        'code': ['0.875rem', { lineHeight: '1.55' }],
      },
      borderRadius: {
        'sm': '6px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
      },
      boxShadow: {
        'card': '0 2px 8px -2px rgba(0,0,0,0.3), 0 1px 3px -1px rgba(0,0,0,0.2)',
        'elevated': '0 8px 24px -4px rgba(0,0,0,0.4), 0 4px 10px -4px rgba(0,0,0,0.3)',
        'glow': '0 0 20px -5px rgba(0, 237, 100, 0.15)',
        'glow-bright': '0 0 30px -5px rgba(0, 237, 100, 0.25)',
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'fade-in': 'fadeIn 300ms ease-out',
        'slide-up': 'slideUp 300ms ease-out',
        'slide-right': 'slideRight 300ms ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          '0%': { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
}
