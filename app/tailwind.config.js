/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      surface: '#F8FAFC',
      'surface-alt': '#F1F5F9',
      border: '#E2E8F0',
      ink: '#0F172A',
      muted: '#475569',
      teal: '#0D9488',
      'teal-dark': '#0F766E',
      'teal-soft': '#CCFBF1',
      mint: '#10B981',
      'mint-soft': '#D1FAE5',
      blue: '#0284C7',
      'blue-soft': '#E0F2FE',
      danger: '#DC2626',
      'danger-dark': '#B91C1C',
      'danger-soft': '#FEF2F2',
      warning: '#D97706',
      'warning-soft': '#FFFBEB',
      camera: '#090F13',
    },
    fontFamily: {
      sans: [
        'Plus Jakarta Sans',
        'Noto Sans Devanagari',
        'system-ui',
        '-apple-system',
        'sans-serif',
      ],
    },
    extend: {
      boxShadow: {
        card: '0 4px 20px -6px rgba(15, 23, 42, 0.08), 0 1px 4px -1px rgba(15, 23, 42, 0.04)',
        elevated: '0 14px 32px -12px rgba(13, 148, 136, 0.28)',
        sheet: '0 -12px 36px -8px rgba(9, 15, 19, 0.45)',
      },
    },
  },
  plugins: [],
};
