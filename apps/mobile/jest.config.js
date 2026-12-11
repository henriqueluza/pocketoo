module.exports = {
  displayName: 'mobile',
  preset: 'jest-expo',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Os ícones são ESM na condição `react-native`; no Jest vale o build CommonJS do pacote.
    '^lucide-react-native$': require.resolve('lucide-react-native'),
  },
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
};
