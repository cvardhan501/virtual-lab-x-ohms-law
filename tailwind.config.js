/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          primary: '#10233F',
          secondary: '#18365B',
        },
        brand: {
          blue: '#1769E0',
          lightBlue: '#EAF3FF',
          bg: '#F5F7FA',
          text: '#172B4D',
          muted: '#66758A',
          green: '#19A66A',
          purple: '#7654D6',
          border: '#DCE3ED',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
