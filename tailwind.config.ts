import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        lg: '2rem',
        xl: '3rem',
        '2xl': '4rem',
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1440px',
      },
    },
    extend: {
      colors: {
        brand: {
          onyx: '#171717',
          charcoal: '#262626',
          muted: '#777777',
          border: '#EAE8E5',
          alabaster: '#FFFFFF',
          cashmere: '#F8F7F5',
          gold: '#B59A78',
          'gold-light': '#D4C3AC',
          whatsapp: '#1F8C4D',
          emerald: '#265239',
          accent: '#B59A78',
          surface: '#F8F7F5',
          secondary: '#777777',
          dark: '#171717',
        },
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Playfair Display', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      aspectRatio: {
        '4/5': '4 / 5',
        '3/4': '3 / 4',
        '21/9': '21 / 9',
      },
      letterSpacing: {
        'widest-luxury': '0.15em',
        'tight-luxury': '-0.02em',
      },
      transitionTimingFunction: {
        'luxury': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'luxury-bounce': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      boxShadow: {
        'luxury-subtle': '0 4px 20px -2px rgba(10, 10, 10, 0.05)',
        'luxury-hover': '0 10px 30px -4px rgba(10, 10, 10, 0.08)',
        'gold-glow': '0 4px 20px rgba(197, 168, 128, 0.15)',
      },
    },
  },
  plugins: [],
};

export default config;
