// Test-only stand-in for @logseq/libs. The real library executes browser-only
// code (touches window/self/document) at import time, which breaks the Node
// test environment. Production code only relies on the global `logseq` object,
// which tests stub directly, so an empty module is sufficient here.
export {};
