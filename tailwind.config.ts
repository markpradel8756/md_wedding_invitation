import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  content: [
    './components/**/*.{js,vue,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './plugins/**/*.{js,ts}',
    './app.vue',
    './error.vue'
  ],
  theme: {
    extend: {
      colors: {
        // Strict Official Wedding Palette
        navy: {
          DEFAULT: '#192F4F',
          deep: '#112138',
          soft: '#223E66',
          muted: '#2D4A73'
        },
        'burnt-orange': {
          DEFAULT: '#C65D32',
          dark: '#AD4D26',
          light: '#D4734B'
        },
        rust: {
          DEFAULT: '#994A32',
          dark: '#7E3B27',
          light: '#B05B41'
        },
        champagne: {
          DEFAULT: '#E0D5B2',
          dark: '#CBB98A',
          light: '#ECE4CA'
        },
        ivory: {
          DEFAULT: '#F8F5EB',
          warm: '#F1EBDC',
          cream: '#FCFBF7'
        }
      },
      fontFamily: {
        script: ['"Great Vibes"', 'cursive'],
        handwriting: ['"Dancing Script"', 'cursive'],
        heading: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"Lora"', 'Georgia', 'serif']
      },
      boxShadow: {
        paper: '0 14px 36px -10px rgba(10, 20, 36, 0.45), 0 4px 12px -2px rgba(10, 20, 36, 0.28)',
        'paper-lg': '0 24px 54px -14px rgba(8, 16, 30, 0.6), 0 8px 20px -4px rgba(8, 16, 30, 0.35)',
        polaroid: '0 16px 32px -8px rgba(10, 20, 36, 0.55), 0 2px 6px rgba(10, 20, 36, 0.3)',
        wax: '0 8px 18px rgba(10, 20, 36, 0.45), inset 0 2px 4px rgba(255, 255, 255, 0.45)',
        envelope: '0 25px 60px -12px rgba(8, 15, 28, 0.68)'
      },
      animation: {
        'vinyl-spin': 'vinylSpin 7s linear infinite',
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 2.8s ease-in-out infinite'
      },
      keyframes: {
        vinylSpin: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' }
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' }
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.85', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.04)' }
        }
      }
    }
  },
  plugins: []
}
