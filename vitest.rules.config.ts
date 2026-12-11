import { defineConfig } from "vitest/config";

// Separate from the normal tests because these need the Firestore emulator (and Java) running.
export default defineConfig({ test: { include: ["tests/firestore.rules.test.ts"] } });
