/**
 * @fileoverview Unit tests for ShoppingValidator utility functions.
 */
import { describe, it, expect } from "vitest";
import { validateDescriptionForLLM } from "@server/util/ShoppingValidator.js";

describe("validateDescriptionForLLM", () => {
  it("should return true for null input", () => {
    expect(validateDescriptionForLLM(null)).toBe(true);
  });

  it("should return true for undefined input", () => {
    expect(validateDescriptionForLLM(undefined)).toBe(true);
  });

  it("should return true for non-string input (number)", () => {
    expect(validateDescriptionForLLM(42)).toBe(true);
  });

  it("should return true for empty string", () => {
    expect(validateDescriptionForLLM("")).toBe(true);
  });

  it("should return true for whitespace-only string", () => {
    expect(validateDescriptionForLLM("   ")).toBe(true);
  });

  it("should return true when description contains digits 1-3", () => {
    expect(validateDescriptionForLLM("Step 1: cook pasta")).toBe(true);
  });

  it("should return true when description contains digits like '23'", () => {
    expect(validateDescriptionForLLM("Use 23g of salt")).toBe(true);
  });

  it("should return false for a valid description without digits 1-3", () => {
    expect(validateDescriptionForLLM("A delicious Italian pasta dish.")).toBe(false);
  });

  it("should return false for a description containing digits 4 or higher only", () => {
    expect(validateDescriptionForLLM("Use 400ml of water and 50g of pasta")).toBe(false);
  });
});

