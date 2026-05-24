// Vitest setup: polyfill globals that @logseq/libs assumes exist in a browser.
// The Node test environment does not provide `self`, and the library touches
// it at module-eval time.
(globalThis as Record<string, unknown>).self ??= globalThis;
