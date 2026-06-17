/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#2D8CFF',
        secondary: '#EAF4FF',
        success: '#28A745',
        danger: '#DC3545',
        appbg: '#F8FAFC'
      },
      borderRadius: {
        clinic: '12px'
      },
      boxShadow: {
        soft: '0 8px 24px rgba(15, 23, 42, 0.06)'
      }
    }
  },
  plugins: []
};
