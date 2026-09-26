/**
 * @fileoverview Unit tests for MealFactory.fromStringToJson
 */
import { describe, it, expect, vi } from "vitest";
import { fromStringToJson } from "@server/factory/MealFactory.js";
import { ExternalServiceError } from "@server/errors/ServerError.js";

vi.mock("@server/util/Logger.js", () => ({
  logger: { error: vi.fn(), info: vi.fn(), debug: vi.fn(), warn: vi.fn() },
}));

const validMeal = {
  name: "Pasta",
  description: "Italian classic",
  ingredients: [],
  newIngredients: [],
  kcal: 400,
  protein: 14,
  fat: 5,
  carbs: 70,
  preparation: "Boil pasta",
  cookingTime: 20,
};

describe("fromStringToJson", () => {
  it("should parse a clean JSON string", () => {
    const input = JSON.stringify(validMeal);
    const result = fromStringToJson(input);
    expect(result).toEqual(validMeal);
  });

  it("should strip ```json ... ``` markdown fences", () => {
    const input = "```json\n" + JSON.stringify(validMeal) + "\n```";
    const result = fromStringToJson(input);
    expect(result.name).toBe("Pasta");
  });

  it("should strip plain ``` ... ``` fences", () => {
    const input = "```\n" + JSON.stringify(validMeal) + "\n```";
    const result = fromStringToJson(input);
    expect(result.name).toBe("Pasta");
  });

  it("should throw ExternalServiceError for null input", () => {
    expect(() => fromStringToJson(null)).toThrow(ExternalServiceError);
    expect(() => fromStringToJson(null)).toThrow("Invalid or empty response received from LLM");
  });

  it("should throw ExternalServiceError for empty string", () => {
    expect(() => fromStringToJson("")).toThrow(ExternalServiceError);
  });

  it("should throw ExternalServiceError for non-string input", () => {
    expect(() => fromStringToJson(123)).toThrow(ExternalServiceError);
  });

  it("should throw ExternalServiceError when JSON is malformed", () => {
    expect(() => fromStringToJson("{invalid json}")).toThrow(ExternalServiceError);
    expect(() => fromStringToJson("{invalid json}")).toThrow("Failed to parse recipe data from AI service");
  });
});

