/** @type {import('tailwindcss').Config} */
// Kos Rindang Tarakan — Tailwind Brand Theme Preset Final (Solid Green + Coklat Muda)
export default {
  theme: {
    extend: {
      colors: {
        rindang: {
          950: '#051E15',
          900: '#093022', // Primary Brand (Logo BG)
          800: '#114D37',
          700: '#1B6B4E',
          100: '#E9F4EF',
          50:  '#F7FAF8',
        },
        coklat: {
          muda: '#C49A6C',  // Primary Shiny Button
          hover: '#B38656', // Shiny Button Hover
          emas: '#DFBB82',  // Logo Champagne Gold
          tua: '#8F6632',   // Accessible Warm Text on White
          soft: '#FAF5EE',  // Warm Cream Tint
        },
        ink: {
          DEFAULT: '#14241E',
          muted: '#50635B',
        },
      },
      fontFamily: {
        display: ['"Outfit"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Montserrat"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -10px rgba(9, 48, 34, 0.10)',
      },
    },
  },
};
