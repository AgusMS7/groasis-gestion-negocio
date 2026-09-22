// commitlint config — Conventional Commits (ver docs/workflow.md)
// convención: type(scope): descripción en español, máx 72 caracteres en el header.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 72],
    'body-max-line-length': [2, 'always', Infinity],
  },
};