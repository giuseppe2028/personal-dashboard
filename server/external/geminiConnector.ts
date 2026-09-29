/**
 * @fileoverview Connector for OpenRouter Gemini API interactions.
 * @module external/geminiConnector
 */

import "dotenv/config";
import { OpenRouter } from "@openrouter/sdk";
import { logger } from "../util/Logger.ts";
import { ExternalServiceError } from "../errors/ServerError.ts";

/**
 * Ruolo e contenuto di un messaggio di chat, nel formato atteso da OpenRouter.
 */
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

// NOTE: "@openrouter/sdk" potrebbe non fornire dichiarazioni di tipo
// complete/ufficiali al momento della scrittura. Se il compilatore segnala
// "Could not find a declaration file for module '@openrouter/sdk'", valutare
// l'aggiunta di un modulo ambientale (es. src/types/openrouter.d.ts con
// `declare module "@openrouter/sdk";`) oppure verificare se il pacchetto
// espone tipi propri in una versione più recente.

const openrouter = new OpenRouter({
  apiKey: process.env.GOOGLE_API_KEY || process.env.OPENROUTER_API_KEY,
});

/**
 * Sends chat completion request to Gemini model via OpenRouter.
 *
 * @param messages - Array of conversation messages.
 * @returns Raw OpenRouter response object.
 * @throws {ExternalServiceError} If the API request fails.
 */
export const interactionWithGemini = async (messages: ChatMessage[]): Promise<any> => {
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
    const err = error as Error;
    logger.error("Error communicating with Gemini via OpenRouter:", {
      error: err.message,
      stack: err.stack,
    });
    if (error instanceof ExternalServiceError) {
      throw error;
    }
    throw new ExternalServiceError(`AI Service communication error: ${err.message}`);
  }
};