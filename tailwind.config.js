/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#00ff9f',
          dark: '#00cc7f',
          light: '#33ffb3',
        },
        border: '#2a3242',
        dark: {
          DEFAULT: '#0a0e1a',
          card: '#141824',
          hover: '#1a1f2e',
        },
        danger: {
          DEFAULT: '#ff4757',
          dark: '#cc3946',
        },
        warning: {
          DEFAULT: '#ffa502',
          dark: '#cc8402',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Space Mono', 'monospace'],
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(0, 255, 159, 0.3)',
        'glow-lg': '0 0 40px rgba(0, 255, 159, 0.4)',
        'danger-glow': '0 0 30px rgba(255, 71, 87, 0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 2s infinite',
      },
    },
  },
  plugins: [],
}
