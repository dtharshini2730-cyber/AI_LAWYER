/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          primary: '#111111',
          deep: '#000000',
          secondary: '#262626',
          light: '#F3F4F6',
        },
        surface: {
          page: '#F7F9FC',
          card: '#FFFFFF',
          border: '#E4EAF1',
        },
        ink: {
          main: '#1D2939',
          secondary: '#667085',
        },
        status: {
          success: '#16845B',
          warning: '#B7791F',
          error: '#C0392B',
        },
        gold: {
          accent: '#D4AF37',
          engraved: '#B58B1C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
