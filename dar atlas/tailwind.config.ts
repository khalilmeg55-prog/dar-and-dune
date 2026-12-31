import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        sand: {
          50: '#FAF4EA',
          100: '#F3E8D7',
          200: '#E8D6BC',
          300: '#D8BE9B',
          400: '#C29D70'
        },
        ink: {
          DEFAULT: '#2B1809',
          soft: '#4B3320',
          muted: '#7C6550'
        },
        espresso: '#5C2709',
        clay: {
          50: '#F9EBE1',
          100: '#F1D3BE',
          200: '#E3B08F',
          300: '#D98A5B',
          500: '#A5471D',
          600: '#8B3914',
          700: '#702C0E'
        },
        gold: {
          100: '#F4E6C8',
          400: '#CE9A52',
          500: '#B98434',
          600: '#9A6A25'
        },
        olive: {
          100: '#E9EADC',
          500: '#6C7352',
          600: '#565C40'
        }
      },
      fontFamily: {
        serif: [
          'var(--font-cormorant)',
          '"Cormorant Garamond"',
          'Georgia',
          'Cambria',
          '"Times New Roman"',
          'serif'
        ],
        sans: [
          'var(--font-jost)',
          '"Segoe UI"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif'
        ]
      },
      boxShadow: {
        card: '0 1px 2px rgba(43,24,9,0.06), 0 12px 32px -18px rgba(43,24,9,0.25)',
        lift: '0 2px 4px rgba(43,24,9,0.08), 0 20px 44px -20px rgba(43,24,9,0.35)'
      },
      maxWidth: {
        page: '1200px'
      }
    }
  },
  plugins: []
};

export default config;
