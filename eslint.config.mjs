// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  {
    files: ['**/*.ts', '**/*.vue'],
    rules: {
      // Disabled to allow intentional non-breaking spaces (&nbsp;) in French text strings
      // which are required for proper typography (e.g., spaces before punctuation marks like ?, !, :)
      'no-irregular-whitespace': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/no-unused-properties': 'error',
      'vue/require-explicit-emits': 'error',
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      // A key left out of a rest object is named `_key`: every unused binding is visible.
      '@typescript-eslint/no-unused-vars': ['error', { args: 'after-used', argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: false }],
    },
  },
)
