/**
 * @fileoverview Unit tests for geminiConnector.interactionWithGemini
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("dotenv/config", () => ({}));
vi.mock("@server/util/Logger.js", () => ({
  logger: { error: vi.fn(), info: vi.fn(), debug: vi.fn(), warn: vi.fn() },
}));

// Use vi.hoisted() so the mock fn is available before vi.mock hoisting
const { mockSend } = vi.hoisted(() => ({ mockSend: vi.fn() }));

vi.mock("@openrouter/sdk", () => ({
  OpenRouter: vi.fn().mockImplementation(() => ({
    chat: { send: mockSend },
  })),
}));

import { interactionWithGemini } from "@server/external/geminiConnector.js";
import { ExternalServiceError } from "@server/errors/ServerError.js";

const validMessages = [
  { role: "system", content: "You are a chef" },
  { role: "user", content: "Make pasta" },
];

const validResponse = {
  choices: [{ message: { content: '{"name":"Pasta"}' } }],
};

describe("interactionWithGemini", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return the API response on success", async () => {
    mockSend.mockResolvedValue(validResponse);
    const result = await interactionWithGemini(validMessages);
    expect(result).toEqual(validResponse);
    expect(mockSend).toHaveBeenCalledOnce();
  });

  it("should throw ExternalServiceError when response is null", async () => {
    mockSend.mockResolvedValue(null);
    await expect(interactionWithGemini(validMessages)).rejects.toThrow(ExternalServiceError);
    await expect(interactionWithGemini(validMessages)).rejects.toThrow("Empty response received from AI model");
  });

  it("should throw ExternalServiceError when choices array is empty", async () => {
    mockSend.mockResolvedValue({ choices: [] });
    await expect(interactionWithGemini(validMessages)).rejects.toThrow(ExternalServiceError);
  });

  it("should throw ExternalServiceError when choices is missing", async () => {
    mockSend.mockResolvedValue({});
    await expect(interactionWithGemini(validMessages)).rejects.toThrow(ExternalServiceError);
  });

  it("should re-throw ExternalServiceError directly if already that type", async () => {
    const originalError = new ExternalServiceError("Already wrapped");
    mockSend.mockRejectedValue(originalError);
    await expect(interactionWithGemini(validMessages)).rejects.toThrow("Already wrapped");
  });

  it("should wrap generic errors in ExternalServiceError", async () => {
    mockSend.mockRejectedValue(new Error("Network timeout"));
    await expect(interactionWithGemini(validMessages)).rejects.toThrow(ExternalServiceError);
    await expect(interactionWithGemini(validMessages)).rejects.toThrow("AI Service communication error: Network timeout");
  });

  it("should use custom model from GEMINI_MODEL env var", async () => {
    process.env.GEMINI_MODEL = "google/gemini-pro";
    mockSend.mockResolvedValue(validResponse);
    await interactionWithGemini(validMessages);
    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        chatRequest: expect.objectContaining({ model: "google/gemini-pro" }),
      })
    );
    delete process.env.GEMINI_MODEL;
  });
});

