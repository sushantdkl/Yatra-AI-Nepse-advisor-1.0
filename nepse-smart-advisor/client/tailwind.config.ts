import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0D1B2A',
        accent: '#2E86C1',
        success: '#27AE60',
        danger: '#E74C3C',
        warning: '#F39C12',
        dark: '#1a2332',
      },
    },
  },
  plugins: [],
};

export default config;
