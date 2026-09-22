/**
 * @fileoverview Controller managing Meals, Ingredients, and Shopping List business logic.
 * @module controller/ShoppingController
 */

import { Op } from "sequelize";
import Ingredient from "../model/Ingredient.js";
import Meal from "../model/Meal.js";
import Shopping from "../model/Shopping.js";
import { AlreadyExistsError, NotFoundError, ValidationError } from "../errors/ServerError.js";
import { interactWithGemini } from "../external/ShoppingGeminiService.js";
import { logger } from "../util/Logger.js";

/**
 * @typedef {import("../model/Ingredient.js").IngredientAttributes} IngredientAttributes
 * @typedef {import("../model/Meal.js").MealAttributes} MealAttributes
 * @typedef {import("../model/Shopping.js").ShoppingAttributes} ShoppingAttributes
 * @typedef {import("../factory/MealFactory.js").GeneratedMealResponse} GeneratedMealResponse
 */

/**
 * @typedef {Object} InsertMealInput
 * @property {string} name - Name of the meal.
 * @property {string} [description] - Optional description.
 * @property {string[]} [ingredients] - Array of ingredient names provided by user.
 */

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
 * Inserts a single new ingredient into the database.
 *
 * @param {Partial<IngredientAttributes>} ingredientData - Data for the new ingredient.
 * @returns {Promise<Ingredient>} Newly created ingredient record.
 * @throws {AlreadyExistsError} If an ingredient with the same name already exists.
 * @throws {ValidationError} If required fields are missing.
 */
export const insertIngredient = async (ingredientData) => {
  if (!ingredientData || !ingredientData.name) {
    throw new ValidationError("Ingredient name is required");
  }

  const existing = await Ingredient.findOne({ where: { name: ingredientData.name } });
  if (existing) {
    throw new AlreadyExistsError(`Ingredient '${ingredientData.name}' already exists`);
  }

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
 * @param {Partial<IngredientAttributes>} ingredientData - Fields to update.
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

// ==========================================
// Meal Operations
// ==========================================

/**
 * Retrieves all meals matching optional query filters, including associated ingredients.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const getAllMeals = async (filters = {}) => {
  try {
    const meals = await Meal.findAll({
      where: filters,
      include: [
        {
          model: Ingredient,
          through: { attributes: [] },
        },
      ],
    });
    return meals;
  } catch (error) {
    logger.error("Error fetching meals:", { error: error.message });
    throw error;
  }
};

/**
 * Retrieves a single meal by ID along with its ingredients.
 *
 * @param {number|string} id - Meal ID.
 * @returns {Promise<Meal>} Meal instance.
 * @throws {NotFoundError} If meal with specified ID is not found.
 */
export const getSingleMeal = async (id) => {
  try {
    const meal = await Meal.findByPk(id, {
      include: [
        {
          model: Ingredient,
          through: { attributes: [] },
        },
      ],
    });

    if (!meal) {
      throw new NotFoundError(`Meal with id ${id} not found`);
    }

    return meal;
  } catch (error) {
    logger.error("Error fetching single meal:", { error: error.message, id });
    throw error;
  }
};

/**
 * Creates a new meal using AI-enrichment (Gemini).
 *
 * @param {InsertMealInput} mealData - Input data containing meal name and optional ingredients.
 * @returns {Promise<Meal>} Newly created meal with associated ingredients.
 * @throws {AlreadyExistsError} If meal with same name already exists.
 * @throws {ValidationError} If meal name is missing.
 */
export const insertMeal = async (mealData) => {
  if (!mealData || !mealData.name) {
    throw new ValidationError("Meal name is required");
  }

  logger.info("Inserting meal request received:", { name: mealData.name });

  // 1. Check if meal already exists
  const existingMeal = await Meal.findOne({ where: { name: mealData.name } });
  if (existingMeal) {
    throw new AlreadyExistsError(`Meal '${mealData.name}' already exists in database`);
  }

  // 2. Resolve existing vs non-existing ingredients in DB
  const rawIngredients = Array.isArray(mealData.ingredients) ? mealData.ingredients : [];
  let registeredIngredients = [];
  let ingredientsNotInDatabase = [];

  if (rawIngredients.length > 0) {
    const ingredientNames = rawIngredients.map((item) => (typeof item === "string" ? item : item.name));

    registeredIngredients = await Ingredient.findAll({
      where: {
        name: {
          [Op.in]: ingredientNames,
        },
      },
    });

    const registeredNamesSet = new Set(registeredIngredients.map((i) => i.name.toLowerCase()));
    ingredientsNotInDatabase = ingredientNames.filter((name) => !registeredNamesSet.has(name.toLowerCase()));
  }

  // 3. Prepare structured message prompt for Gemini
  const promptPayload = {
    name: mealData.name,
    description: mealData.description || "",
    ingredients: rawIngredients,
    registeredIngredients: registeredIngredients.map((ing) => ({
      id: ing.id,
      name: ing.name,
      kcal: ing.kcal,
      protein: ing.protein,
      fat: ing.fat,
      carbs: ing.carbs,
    })),
  };

  const messageString = JSON.stringify(promptPayload);
  logger.debug("Prompt payload prepared for Gemini:", { messageString });

  // 4. Call Gemini AI service
  const generatedData = await interactWithGemini(messageString);
  logger.info("Gemini response parsed successfully for meal:", { name: generatedData.name });

  // 5. Persist Meal and Ingredients in database
  const createdMeal = await saveMeal(generatedData);
  const createdIngredients = await saveNewIngredients(generatedData.newIngredients || []);

  // 6. Associate all ingredients with the Meal
  const allIngredientsToAssociate = [...registeredIngredients, ...createdIngredients];
  if (allIngredientsToAssociate.length > 0) {
    await createdMeal.addIngredients(allIngredientsToAssociate);
  }

  // Reload with associations and return
  return await getSingleMeal(createdMeal.id);
};

/**
 * Updates an existing meal by ID.
 *
 * @param {number|string} mealId - ID of meal to update.
 * @param {Partial<MealAttributes>} mealData - Updated meal attributes.
 * @returns {Promise<Meal>} Updated meal instance.
 * @throws {NotFoundError} If meal is not found.
 */
export const updateMeal = async (mealId, mealData) => {
  const meal = await Meal.findByPk(mealId);
  if (!meal) {
    throw new NotFoundError(`Meal with id ${mealId} not found`);
  }

  try {
    await meal.update(mealData);
    logger.info("Meal updated successfully:", { id: mealId });
    return await getSingleMeal(mealId);
  } catch (error) {
    logger.error("Error updating meal:", { error: error.message, mealId });
    throw error;
  }
};

/**
 * Deletes a meal by ID.
 *
 * @param {number|string} mealId - ID of meal to delete.
 * @returns {Promise<{ message: string }>} Confirmation response.
 * @throws {NotFoundError} If meal is not found.
 */
export const deleteMeal = async (mealId) => {
  const meal = await Meal.findByPk(mealId);
  if (!meal) {
    throw new NotFoundError(`Meal with id ${mealId} not found`);
  }

  try {
    await meal.destroy();
    logger.info("Meal deleted successfully:", { id: mealId });
    return { message: `Meal with id ${mealId} deleted successfully` };
  } catch (error) {
    logger.error("Error deleting meal:", { error: error.message, mealId });
    throw error;
  }
};

// ==========================================
// Shopping List Operations
// ==========================================

/**
 * Retrieves all items in the shopping list.
 *
 * @returns {Promise<Shopping[]>} List of shopping items.
 */
export const getShoppingList = async () => {
  try {
    const shoppingList = await Shopping.findAll();
    return shoppingList;
  } catch (error) {
    logger.error("Error fetching shopping list:", { error: error.message });
    throw error;
  }
};

/**
 * Adds an item to the shopping list.
 *
 * @param {Partial<ShoppingAttributes>} itemData - Shopping item attributes.
 * @returns {Promise<Shopping>} Created shopping item.
 */
export const addToShoppingList = async (itemData) => {
  if (!itemData || !itemData.name) {
    throw new ValidationError("Shopping item name is required");
  }

  try {
    const item = await Shopping.create(itemData);
    logger.info("Shopping item added:", { id: item.id, name: item.name });
    return item;
  } catch (error) {
    logger.error("Error adding item to shopping list:", { error: error.message });
    throw error;
  }
};

/**
 * Removes an item from the shopping list by ID.
 *
 * @param {number|string} id - Shopping item ID.
 * @returns {Promise<{ message: string }>} Confirmation response.
 * @throws {NotFoundError} If item is not found.
 */
export const removeFromShoppingList = async (id) => {
  const item = await Shopping.findByPk(id);
  if (!item) {
    throw new NotFoundError(`Shopping item with id ${id} not found`);
  }

  try {
    await item.destroy();
    logger.info("Shopping item removed:", { id });
    return { message: `Shopping item with id ${id} removed successfully` };
  } catch (error) {
    logger.error("Error removing shopping item:", { error: error.message, id });
    throw error;
  }
};

// ==========================================
// Helper Functions
// ==========================================

/**
 * Saves a meal record into the database from the generated LLM structure.
 *
 * @param {GeneratedMealResponse} mealToInsert - Parsed meal response from Gemini.
 * @returns {Promise<Meal>} Created Meal record.
 */
const saveMeal = async (mealToInsert) => {
  return await Meal.create({
    name: mealToInsert.name,
    description: mealToInsert.description || "",
    kcal: mealToInsert.kcal || 0,
    protein: mealToInsert.protein || 0,
    fat: mealToInsert.fat || 0,
    carbs: mealToInsert.carbs || 0,
    preparation: mealToInsert.preparation || "",
    cookingTime: mealToInsert.cookingTime || 0,
  });
};

/**
 * Bulk-inserts new ingredients returned by the LLM into the database.
 *
 * @param {Array<Object>} newIngredients - Array of ingredient objects to insert.
 * @returns {Promise<Ingredient[]>} Array of created Ingredient instances.
 */
const saveNewIngredients = async (newIngredients) => {
  if (!newIngredients || newIngredients.length === 0) {
    return [];
  }

  const sanitized = newIngredients.map((item) => ({
    name: item.name,
    kcal: item.kcal || 0,
    protein: item.protein || 0,
    fat: item.fat || 0,
    carbs: item.carbs || 0,
  }));

  logger.info("Bulk inserting new ingredients:", { count: sanitized.length });
  return await Ingredient.bulkCreate(sanitized, { ignoreDuplicates: true });
};