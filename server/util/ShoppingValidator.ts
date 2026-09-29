/**
 * @fileoverview Validation helpers for shopping and meal generation inputs.
 * @module util/ShoppingValidator
 */

/**
 * Checks if a description contains invalid patterns or numeric placeholders.
 *
 * @param description - The description text to test.
 * @returns True if the description matches the invalid pattern.
 */
const hasInvalidPattern = (description: string): boolean => {
  return /[1-3]{1,3}/.test(description);
};

/**
 * Validates whether a meal description needs to be generated or enhanced by LLM.
 * Returns true if description is empty, whitespace only, or contains invalid patterns.
 *
 * @param description - Meal description candidate.
 * @returns True if LLM generation is required.
 */
export const validateDescriptionForLLM = (description: string | null | undefined): boolean => {
  if (!description || typeof description !== "string") {
    return true;
  }
  return description.trim() === "" || hasInvalidPattern(description);
};