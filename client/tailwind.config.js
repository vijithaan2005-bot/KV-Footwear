/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        choc: { 900: '#1e0f08', 800: '#2b1810', 700: '#3a2216' },
        coffee: '#4b2e1e',
        mocha: '#6f4a32',
        caramel: '#c68642',
        gold: '#d4a24c',
        beige: '#e8d5b7',
        cream: '#f7efe2',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: { glow: '0 10px 40px -10px rgba(212,162,76,.45)', card: '0 20px 50px -20px rgba(0,0,0,.6)' },
    },
  },
  plugins: [],
};
