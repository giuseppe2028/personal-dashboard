/**
 * @fileoverview Factory utility for parsing and mapping meal and recipe JSON payloads.
 * @module factory/MealFactory
 */

import { ExternalServiceError } from "../errors/ServerError.js";
import { logger } from "../util/Logger.js";

/**
 * @typedef {Object} GeneratedIngredient
 * @property {number} [id] - Database ID if already registered.
 * @property {string} name - Name of the ingredient.
 * @property {number} [quantity] - Quantity of the ingredient.
 * @property {string} [unit] - Unit of measurement.
 * @property {number} [kcal] - Calories.
 * @property {number} [protein] - Protein in grams.
 * @property {number} [fat] - Fat in grams.
 * @property {number} [carbs] - Carbs in grams.
 */

/**
 * @typedef {Object} GeneratedMealResponse
 * @property {string} name - Meal name.
 * @property {string} description - Meal description.
 * @property {GeneratedIngredient[]} ingredients - Existing registered ingredients matched.
 * @property {GeneratedIngredient[]} newIngredients - New ingredients to register in database.
 * @property {number} kcal - Total calories.
 * @property {number} protein - Total protein in grams.
 * @property {number} fat - Total fat in grams.
 * @property {number} carbs - Total carbs in grams.
 * @property {string} preparation - Preparation steps.
 * @property {number} cookingTime - Cooking time in minutes.
 */

/**
 * Safely parses raw string/markdown content from LLM into a typed JSON object.
 * Strips markdown fences if present (e.g. ```json ... ```).
 *
 * @param {string} rawString - Raw text response from LLM.
 * @returns {GeneratedMealResponse} Parsed meal response object.
 * @throws {ExternalServiceError} When JSON parsing fails or payload is malformed.
 */
export const fromStringToJson = (rawString) => {
  if (!rawString || typeof rawString !== "string") {
    throw new ExternalServiceError("Invalid or empty response received from LLM");
  }

  try {
    // Remove markdown code blocks if the model wrapped output with ```json ... ```
    const cleanedString = rawString
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    /** @type {GeneratedMealResponse} */
    const parsed = JSON.parse(cleanedString);
    return parsed;
  } catch (error) {
    logger.error("Failed to parse JSON response from LLM:", {
      error: error.message,
      rawString,
    });
    throw new ExternalServiceError("Failed to parse recipe data from AI service");
  }
};