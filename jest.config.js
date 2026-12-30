module.exports = {
  preset: 'jest-expo',
  setupFiles: ['./jest.setup.js'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.web.tsx', '!src/dominio/tipos.ts'],
  coverageThreshold: { global: { statements: 85, branches: 80, functions: 85, lines: 85 } },
};
