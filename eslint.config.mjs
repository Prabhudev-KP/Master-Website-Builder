import tseslint from 'typescript-eslint';
export default [
  { ignores: ['demo-output/**', 'node_modules/**'] },
  ...tseslint.configs.recommended,
];
