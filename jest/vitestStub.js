// Tests run on Jest. A test that still imports Vitest (e.g. from an older
// branch) lands here instead of failing with "Cannot find module".
throw new Error(
  'This test imports "vitest", but tests run on Jest. Convert it with: node scripts/codemods/vitest-to-jest.mjs <file>'
)
