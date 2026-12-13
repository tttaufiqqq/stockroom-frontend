import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    { ignores: ['dist', 'node_modules'] },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    reactHooks.configs.flat.recommended,
    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: { globals: globals.browser },
        rules: {
            // Tokens must never reach JavaScript-readable storage.
            'no-restricted-globals': ['error', 'localStorage', 'sessionStorage'],
            'no-restricted-properties': [
                'error',
                { object: 'window', property: 'localStorage' },
                { object: 'window', property: 'sessionStorage' },
            ],
        },
    },
);
