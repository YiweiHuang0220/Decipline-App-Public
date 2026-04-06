/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#F9FAFB',
        primary: '#10B981',
        secondary: '#F43F5E',
        accent: '#3B82F6',
      },
      borderRadius: {
        'ios': '1.25rem',
      }
    },
  },
  plugins: [],
}
