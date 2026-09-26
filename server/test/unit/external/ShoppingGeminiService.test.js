/**
 * @fileoverview Unit tests for ShoppingGeminiService.interactWithGemini
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@server/util/Logger.js", () => ({
  logger: { error: vi.fn(), info: vi.fn(), debug: vi.fn(), warn: vi.fn() },
}));

vi.mock("@server/util/constVar.js", () => ({
  INSERTMEALGEMINIMESSAGE: "You are a chef assistant",
}));

// Use vi.hoisted() so mock fns are available before hoisted vi.mock calls
const { mockInteractionWithGemini, mockFromStringToJson } = vi.hoisted(() => ({
  mockInteractionWithGemini: vi.fn(),
  mockFromStringToJson: vi.fn(),
}));

vi.mock("@server/external/geminiConnector.js", () => ({
  interactionWithGemini: mockInteractionWithGemini,
}));

vi.mock("@server/factory/MealFactory.js", () => ({
  fromStringToJson: mockFromStringToJson,
}));

import { interactWithGemini } from "@server/external/ShoppingGeminiService.js";
import { ExternalServiceError } from "@server/errors/ServerError.js";

const parsedMeal = {
  name: "Carbonara",
  description: "Classic Italian",
  ingredients: [],
  newIngredients: [],
  kcal: 600,
  protein: 25,
  fat: 30,
  carbs: 55,
  preparation: "Cook pasta, mix eggs",
  cookingTime: 25,
};

describe("interactWithGemini (ShoppingGeminiService)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return parsed meal on successful Gemini call", async () => {
    const rawContent = JSON.stringify(parsedMeal);
    mockInteractionWithGemini.mockResolvedValue({
      choices: [{ message: { content: rawContent } }],
    });
    mockFromStringToJson.mockReturnValue(parsedMeal);

    const result = await interactWithGemini('{"name":"Carbonara"}');

    expect(mockInteractionWithGemini).toHaveBeenCalledOnce();
    const [calledMessages] = mockInteractionWithGemini.mock.calls[0];
    expect(calledMessages[0].role).toBe("system");
    expect(calledMessages[1].role).toBe("user");
    expect(calledMessages[1].content).toBe('{"name":"Carbonara"}');
    expect(result).toEqual(parsedMeal);
  });

  it("should propagate errors from interactionWithGemini", async () => {
    mockInteractionWithGemini.mockRejectedValue(new ExternalServiceError("API down"));
    await expect(interactWithGemini("test")).rejects.toThrow("API down");
  });

  it("should propagate errors from fromStringToJson", async () => {
    mockInteractionWithGemini.mockResolvedValue({
      choices: [{ message: { content: "bad json" } }],
    });
    mockFromStringToJson.mockImplementation(() => {
      throw new ExternalServiceError("Parse failed");
    });
    await expect(interactWithGemini("test")).rejects.toThrow("Parse failed");
  });

  it("should create isolated message arrays per call (no cross-request leakage)", async () => {
    const rawContent = JSON.stringify(parsedMeal);
    mockInteractionWithGemini.mockResolvedValue({
      choices: [{ message: { content: rawContent } }],
    });
    mockFromStringToJson.mockReturnValue(parsedMeal);

    await interactWithGemini("first call");
    await interactWithGemini("second call");

    const secondCallMessages = mockInteractionWithGemini.mock.calls[1][0];
    expect(secondCallMessages).toHaveLength(2);
    expect(secondCallMessages[1].content).toBe("second call");
  });
});

