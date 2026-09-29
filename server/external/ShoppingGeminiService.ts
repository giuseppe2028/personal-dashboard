/**
 * @fileoverview Service for interacting with Gemini to generate and enrich recipes and ingredients.
 * @module external/ShoppingGeminiService
 */

import { fromStringToJson, type GeneratedMealResponse } from "../factory/MealFactory.ts";
import { INSERTMEALGEMINIMESSAGE } from "../util/constVar.ts";
import { logger } from "../util/Logger.ts";
import { interactionWithGemini, type ChatMessage } from "./geminiConnector.ts";

/**
 * Sends a meal generation request to Gemini with isolated prompt context per invocation.
 *
 * @param inputMessage - JSON serialized prompt containing recipe name, description, and ingredient hints.
 * @returns Structured recipe and ingredients returned by Gemini.
 */
export const interactWithGemini = async (inputMessage: string): Promise<GeneratedMealResponse> => {
  // Isolate conversation messages per request to prevent cross-request leakage
  const messages: ChatMessage[] = [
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