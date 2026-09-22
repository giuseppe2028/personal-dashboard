/**
 * @fileoverview Service for interacting with Gemini to generate and enrich recipes and ingredients.
 * @module external/ShoppingGeminiService
 */

import { fromStringToJson } from "../factory/MealFactory.js";
import { INSERTMEALGEMINIMESSAGE } from "../util/constVar.js";
import { logger } from "../util/Logger.js";
import { interactionWithGemini } from "./geminiConnector.js";

/**
 * @typedef {import("../factory/MealFactory.js").GeneratedMealResponse} GeneratedMealResponse
 */

/**
 * Sends a meal generation request to Gemini with isolated prompt context per invocation.
 *
 * @param {string} inputMessage - JSON serialized prompt containing recipe name, description, and ingredient hints.
 * @returns {Promise<GeneratedMealResponse>} Structured recipe and ingredients returned by Gemini.
 */
export const interactWithGemini = async (inputMessage) => {
  // Isolate conversation messages per request to prevent cross-request leakage
  const messages = [
    {
      role: "system",
      content: INSERTMEALGEMINIMESSAGE,
    },
    {
      role: "user",
      content: inputMessage,
    },
  ];

  logger.info("Requesting meal generation from Gemini AI service");
  const response = await interactionWithGemini(messages);
  const content = response.choices[0].message.content;

  logger.debug("Raw content from Gemini:", { content });
  return fromStringToJson(content);
};