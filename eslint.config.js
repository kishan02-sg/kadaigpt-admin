import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Standard "fetch on mount / dependency change" data-loading pattern
      // (setLoading(true) -> await fetch -> setData) is flagged by this new
      // (react-hooks v7) rule as a cascading-render risk. It's the idiomatic
      // pattern used throughout this app's list pages; disable rather than
      // contort every data-fetching effect.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
])
