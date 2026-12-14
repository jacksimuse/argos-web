/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0B0E',
        charcoal: '#14171D',
        slatecard: '#1B1F27',
        argos: {
          lime: '#16FF00',
          cobalt: '#2D7BFF',
          coral: '#FF3B6B',
          amber: '#FFB020',
          cyan: '#00E5FF',
          violet: '#9B5CFF',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        sans: ['"Pretendard Variable"', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
