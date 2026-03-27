/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        void: '#0a0a0a',
        ink: '#111111',
        border: '#222222',
        dim: '#444444',
        mid: '#888888',
        bright: '#cccccc',
        white: '#f5f5f5',
        accent: '#e8e0d0',
      },
      fontFamily: {
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
