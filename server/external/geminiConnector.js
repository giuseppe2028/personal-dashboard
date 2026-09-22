/**
 * @fileoverview Connector for OpenRouter Gemini API interactions.
 * @module external/geminiConnector
 */

import "dotenv/config";
import { OpenRouter } from "@openrouter/sdk";
import { logger } from "../util/Logger.js";
import { ExternalServiceError } from "../errors/ServerError.js";

/**
 * @typedef {Object} ChatMessage
 * @property {"system" | "user" | "assistant"} role - Role of the message author.
 * @property {string} content - Text content of the message.
 */

const openrouter = new OpenRouter({
  apiKey: process.env.GOOGLE_API_KEY || process.env.OPENROUTER_API_KEY,
});

/**
 * Sends chat completion request to Gemini model via OpenRouter.
 *
 * @param {ChatMessage[]} messages - Array of conversation messages.
 * @returns {Promise<Object>} Raw OpenRouter response object.
 * @throws {ExternalServiceError} If the API request fails.
 */
export const interactionWithGemini = async (messages) => {
  try {
    const modelName = process.env.GEMINI_MODEL || "google/gemini-2.5-flash";
    logger.debug("Sending chat request to Gemini:", { model: modelName, messageCount: messages.length });

    const response = await openrouter.chat.send({
      chatRequest: {
        model: modelName,
        messages: messages,
      },
    });

    if (!response || !response.choices || response.choices.length === 0) {
      throw new ExternalServiceError("Empty response received from AI model");
    }

    logger.debug("Received response from Gemini API");
    return response;
  } catch (error) {
    logger.error("Error communicating with Gemini via OpenRouter:", {
      error: error.message,
      stack: error.stack,
    });
    if (error instanceof ExternalServiceError) {
      throw error;
    }
    throw new ExternalServiceError(`AI Service communication error: ${error.message}`);
  }
};