import { expect } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

// Vitest globals: ensure matchers work when tests use global expect
const g = globalThis as typeof globalThis & { expect?: typeof expect };
if (g.expect && g.expect !== expect) {
  g.expect.extend(matchers);
}
