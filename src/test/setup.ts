import { expect } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

type VitestGlobal = typeof globalThis & {
  expect?: typeof expect;
};

const globalExpect = (globalThis as VitestGlobal).expect;
globalExpect?.extend(matchers);
