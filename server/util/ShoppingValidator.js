/**
 * @fileoverview Validation helpers for shopping and meal generation inputs.
 * @module util/ShoppingValidator
 */

/**
 * Checks if a description contains invalid patterns or numeric placeholders.
 *
 * @param {string} description - The description text to test.
 * @returns {boolean} True if the description matches the invalid pattern.
 */
const hasInvalidPattern = (description) => {
  return /[1-3]{1,3}/.test(description);
};

/**
 * Validates whether a meal description needs to be generated or enhanced by LLM.
 * Returns true if description is empty, whitespace only, or contains invalid patterns.
 *
 * @param {string | null | undefined} description - Meal description candidate.
 * @returns {boolean} True if LLM generation is required.
 */
export const validateDescriptionForLLM = (description) => {
  if (!description || typeof description !== "string") {
    return true;
  }
  return description.trim() === "" || hasInvalidPattern(description);
};