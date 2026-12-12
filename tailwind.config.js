/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/views/**/*.pug',
    './src/public/js/**/*.js',
    './src/client/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Signature Brass-Yellow Accent
        primary: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
        },
        // Neutralized secondary (no purple/violet)
        secondary: {
          50: '#f5f4f1',
          100: '#e7e5e0',
          200: '#d0cdc6',
          300: '#a8a298',
          400: '#7a756d',
          500: '#524f4a',
          600: '#262626',
          700: '#1c1c1c',
          800: '#141414',
          900: '#0e0e0e',
        },
        // Warm Ebony Black Neutral Ramp (zero blue/purple cast)
        obsidian: {
          950: '#080808',
          900: '#0e0e0e',
          850: '#141414',
          800: '#1c1c1c',
          700: '#262626',
        },
        // Warm neutral scale replacing cool blue-slate
        dark: {
          50: '#f4f1ea',
          100: '#e6e2d8',
          200: '#ccc7bc',
          300: '#a8a298',
          400: '#858077',
          500: '#66625b',
          600: '#45433e',
          700: '#262626',
          800: '#1c1c1c',
          900: '#141414',
          950: '#080808',
        },
        ink: {
          primary: '#f4f1ea',
          secondary: '#a8a298',
          muted: '#7a756d',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'Inter', 'sans-serif'],
        heading: ['"Playfair Display"', 'Georgia', 'serif'],
        ui: ['"Be Vietnam Pro"', 'Inter', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      container: {
        center: true,
        padding: {
          DEFAULT: '1rem',
          sm: '1.5rem',
          lg: '2rem',
          xl: '3rem',
        },
      },
      boxShadow: {
        'surface': '0 1px 0 0 rgba(244, 241, 234, 0.06) inset',
        'elevated': '0 16px 40px -12px rgba(0, 0, 0, 0.72)',
      },
      transitionTimingFunction: {
        'studio': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
