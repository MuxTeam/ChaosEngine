import tseslint from 'typescript-eslint';
export default [
  { ignores:['**/dist/**','**/node_modules/**','**/coverage/**'] },
  ...tseslint.configs.recommended,
  { files:['**/*.ts','**/*.tsx'],rules:{'@typescript-eslint/no-non-null-assertion':'off'} }
];
