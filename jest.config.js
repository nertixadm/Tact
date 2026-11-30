/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  // Тесты только на чистую логику, без рендера компонентов
  testMatch: ["**/__tests__/**/*.test.ts"],
};
