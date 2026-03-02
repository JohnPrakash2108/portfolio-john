/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                village: {
                    earth: '#8B7355',
                    roof: '#654321',
                    sun: '#FF8C00',
                    gold: '#FFD699',
                    dust: '#C4A265',
                },
                town: {
                    concrete: '#666677',
                    road: '#333340',
                    light: '#FFDD88',
                },
                city: {
                    dark: '#050510',
                    deep: '#0a0a1a',
                    card: '#0d0d2b',
                },
                neon: {
                    cyan: '#00f0ff',
                    violet: '#8b5cf6',
                    magenta: '#ff00ff',
                    pink: '#ff6ec7',
                    orange: '#ff6a00',
                },
            },
            fontFamily: {
                display: ['Orbitron', 'sans-serif'],
                cinematic: ['Cinzel', 'serif'],
                body: ['Inter', 'sans-serif'],
                mono: ['JetBrains Mono', 'monospace'],
            },
            animation: {
                'float': 'float 6s ease-in-out infinite',
                'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
                'spin-slow': 'spin 20s linear infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0px)' },
                    '50%': { transform: 'translateY(-20px)' },
                },
                pulseGlow: {
                    '0%, 100%': { opacity: 0.6 },
                    '50%': { opacity: 1 },
                },
            },
        },
    },
    plugins: [],
}
