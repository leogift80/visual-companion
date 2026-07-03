import type { Config } from 'tailwindcss'

// Calm, soft palette. High contrast text on warm cream. Big rounded shapes.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF6F0',
        sand: '#F1E9DD',
        ink: '#2D2A26',
        teal: { DEFAULT: '#6FB3B8', deep: '#4F9298' },
        peach: '#F4C9A8',
        sage: '#A8C6A1',
        coral: '#E8A598',
      },
      borderRadius: {
        xl2: '2rem',
        xl3: '2.5rem',
      },
      fontFamily: {
        // Rounded, friendly, and 100% offline: ui-rounded → SF Rounded on iPad.
        sans: [
          'ui-rounded',
          '"SF Pro Rounded"',
          '"Hiragino Maru Gothic ProN"',
          'Quicksand',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 8px 24px -8px rgba(45,42,38,0.18)',
        card: '0 12px 30px -10px rgba(45,42,38,0.22)',
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        popin: {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        sparkle: {
          '0%,100%': { opacity: '0.3', transform: 'scale(0.9)' },
          '50%': { opacity: '1', transform: 'scale(1.15)' },
        },
      },
      animation: {
        floaty: 'floaty 3s ease-in-out infinite',
        popin: 'popin 0.5s cubic-bezier(0.34,1.56,0.64,1) both',
        sparkle: 'sparkle 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
