import type { Config } from 'tailwindcss'

export default {
  content: ['./app/**/*.{vue,js,ts}'],
  plugins: [require('daisyui')],
  daisyui: {
    themes: [
      {
        ferans: {
          primary: '#1c1917',
          'primary-content': '#ffffff',
          secondary: '#c9973f',
          'secondary-content': '#1c1917',
          accent: '#6a3c47',
          'accent-content': '#ffffff',
          neutral: '#44403c',
          'neutral-content': '#f5f5f4',
          'base-100': '#ffffff',
          'base-200': '#f8f7f5',
          'base-300': '#ede9e3',
          'base-content': '#1c1917',
          info: '#3b82f6',
          'info-content': '#ffffff',
          success: '#16a34a',
          'success-content': '#ffffff',
          warning: '#d97706',
          'warning-content': '#ffffff',
          error: '#dc2626',
          'error-content': '#ffffff',
        },
      },
    ],
    darkTheme: false,
    base: true,
    styled: true,
    utils: true,
    logs: false,
  },
} satisfies Config
