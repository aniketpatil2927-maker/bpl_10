/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef3f9',
          100: '#d7e2f0',
          600: '#1a3c6e',
          700: '#143059',
          800: '#0F274A',
          900: '#0a1b33',
          950: '#061121',
        },
        gold: {
          50: '#fefae8',
          100: '#fdf2c2',
          300: '#f5d76e',
          400: '#e9c144',
          500: '#D4AF37',
          600: '#b88c1e',
          700: '#926916',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        devanagari: ['"Noto Sans Devanagari"', '"Nirmala UI"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
