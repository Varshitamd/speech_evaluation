/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
            colors: {
                sakura: {
                    50: '#fff1f5',
                    100: '#ffe4ec',
                    200: '#ffccd9',
                    300: '#ffa3bb',
                    400: '#ff6e94',
                    500: '#ff3d6e',
                    600: '#f01a52',
                    700: '#cc0d40',
                    800: '#a80f38',
                    900: '#8c1035',
                },
                ink: {
                    900: '#0d0d14',
                    800: '#1a1a2e',
                    700: '#16213e',
                    600: '#0f3460',
                },
            },
        },
    },
    plugins: [],
}
