/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'pink-rose': '#F78FB3',
        'royal-blue': '#1877F2',
        lavender: '#C7A0E4',
        charcoal: '#333333',
      },
      fontFamily: {
        sans: ['Poppins', 'Nunito', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-romantic':
          'linear-gradient(135deg, #F78FB3 0%, #C7A0E4 50%, #1877F2 100%)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'fade-in': 'fade-in 0.6s ease-out',
        'fade-in-up': 'fade-in-up 0.6s ease-out',
      },
    },
  },
  plugins: [],
};