import { defineConfig } from "vitest/config";
// Site-build tests run `astro build`: never in parallel.
export default defineConfig({ test: { fileParallelism: false, testTimeout: 120000, hookTimeout: 120000 } });
