/**
 * @fileoverview Controller managing Ingredient business logic.
 * @module controller/IngredientController
 */

import Ingredient from "../model/Ingredient.js";
import { AlreadyExistsError, NotFoundError, ValidationError } from "../errors/ServerError.js";
import { logger } from "../util/Logger.js";

// ==========================================
// Ingredient Operations
// ==========================================

/**
 * Retrieves all ingredients matching optional query filters.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Ingredient[]>} List of ingredient records.
 */
export const getAllIngredients = async (filters = {}) => {
  try {
    const ingredients = await Ingredient.findAll({ where: filters });
    return ingredients;
  } catch (error) {
    logger.error("Error fetching ingredients:", { error: error.message });
    throw error;
  }
};

/**
 * Retrieves a single ingredient by primary key.
 *
 * @param {number|string} ingredientId - ID of the ingredient to retrieve.
 * @returns {Promise<Ingredient|null>} The ingredient record, or null if not found.
 */
export const getSingleIngredient = async (ingredientId) => {
  try {
    const ingredient = await Ingredient.findByPk(ingredientId);
    return ingredient;
  } catch (error) {
    logger.error("Error fetching ingredient:", { error: error.message });
    throw error;
  }
};

/**
 * Inserts a single new ingredient into the database.
 *
 * @param {Partial<import("../model/Ingredient.js").IngredientAttributes>} ingredientData - Data for the new ingredient.
 * @returns {Promise<Ingredient>} Newly created ingredient record.
 * @throws {ValidationError} If required fields are missing.
 * @throws {AlreadyExistsError} If an ingredient with the same name already exists.
 */
export const insertIngredient = async (ingredientData) => {
  if (!ingredientData || !ingredientData.name) {
    throw new ValidationError("Ingredient name is required");
  }

  const existing = await Ingredient.findOne({ where: { name: ingredientData.name } });
  if (existing) {
    throw new AlreadyExistsError(`Ingredient '${ingredientData.name}' already exists`);
  }

  ingredientData.default = true;

  try {
    const ingredient = await Ingredient.create(ingredientData);
    logger.info("Ingredient created successfully:", { id: ingredient.id, name: ingredient.name });
    return ingredient;
  } catch (error) {
    logger.error("Error creating ingredient:", { error: error.message });
    throw error;
  }
};

/**
 * Updates an existing ingredient by ID.
 *
 * @param {number|string} ingredientId - ID of the ingredient to update.
 * @param {Partial<import("../model/Ingredient.js").IngredientAttributes>} ingredientData - Fields to update.
 * @returns {Promise<Ingredient>} Updated ingredient record.
 * @throws {NotFoundError} If the ingredient does not exist.
 */
export const updateIngredient = async (ingredientId, ingredientData) => {
  const ingredient = await Ingredient.findByPk(ingredientId);
  if (!ingredient) {
    throw new NotFoundError(`Ingredient with id ${ingredientId} not found`);
  }

  try {
    await ingredient.update(ingredientData);
    logger.info("Ingredient updated successfully:", { id: ingredientId });
    return ingredient;
  } catch (error) {
    logger.error("Error updating ingredient:", { error: error.message, ingredientId });
    throw error;
  }
};

/**
 * Deletes an ingredient by ID.
 *
 * @param {number|string} ingredientId - ID of the ingredient to delete.
 * @returns {Promise<{ message: string }>} Confirmation message.
 * @throws {NotFoundError} If the ingredient is not found.
 */
export const deleteIngredient = async (ingredientId) => {
  const ingredient = await Ingredient.findByPk(ingredientId);
  if (!ingredient) {
    throw new NotFoundError(`Ingredient with id ${ingredientId} not found`);
  }

  try {
    await ingredient.destroy();
    logger.info("Ingredient deleted successfully:", { id: ingredientId });
    return { message: `Ingredient with id ${ingredientId} deleted successfully` };
  } catch (error) {
    logger.error("Error deleting ingredient:", { error: error.message, ingredientId });
    throw error;
  }
};