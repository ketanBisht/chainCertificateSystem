/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Videaste-inspired palette
                cream: '#F2F2F2',   // page background
                ink: '#111111',   // primary text / elements
                amber: '#FFB800',   // accent
                card: '#FFFFFF',   // card surface
                muted: '#888888',   // secondary text
                border: '#E0E0E0',   // subtle borders
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                display: ['Inter', 'sans-serif'],
            },
            borderRadius: {
                '4xl': '2rem',
                '5xl': '2.5rem',
            },
            fontSize: {
                '8xl': ['6rem', { lineHeight: '1' }],
                '9xl': ['8rem', { lineHeight: '0.95' }],
                '10xl': ['10rem', { lineHeight: '0.9' }],
            },
            letterSpacing: {
                tightest: '-0.04em',
            },
        },
    },
    plugins: [],
}
