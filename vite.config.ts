import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const api = env.VITE_API_URL ?? 'http://localhost:8000';

    // Applies to `npm run preview`, the built app. In production, send the same headers from the host.
    // The dev server is left alone because hot reload needs inline scripts and a websocket.
    const headers = {
        'Content-Security-Policy': [
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self'",
            "img-src 'self' data:",
            `connect-src 'self' ${api}`,
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
        ].join('; '),
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
    };

    return {
        plugins: [react(), tailwindcss()],
        server: { host: 'localhost', port: 5173, strictPort: true },
        preview: { host: 'localhost', port: 5173, strictPort: true, headers },
        test: {
            environment: 'jsdom',
            globals: true,
            setupFiles: ['./src/test-setup.ts'],
        },
    };
});
