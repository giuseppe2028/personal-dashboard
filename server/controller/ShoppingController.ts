/**
 * @fileoverview Controller managing Meals, Ingredients, and Shopping List business logic.
 * @module controller/ShoppingController
 */

import Ingredient from "../model/Ingredient.ts";
import Meal from "../model/Meal.ts";
import Shopping from "../model/Shopping.ts";
import { GenericError } from "../errors/ServerError.ts";
import { logger } from "../util/Logger.ts";

/**
 * @typedef {import("../model/Ingredient.ts").IngredientAttributes} IngredientAttributes
 * @typedef {import("../model/Meal.ts").MealAttributes} MealAttributes
 * @typedef {import("../model/Shopping.ts").ShoppingAttributes} ShoppingAttributes
 * @typedef {import("../factory/MealFactory.ts").GeneratedMealResponse} GeneratedMealResponse
 */

/**
 * @typedef {Object} InsertMealInput
 * @property {string} name - Name of the meal.
 * @property {string} [description] - Optional description.
 * @property {string[]} [ingredients] - Array of ingredient names provided by user.
 */



/**
 * Retrieves all shopping matching optional query filters, including associated ingredients.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const getAllShopping = async (filters = {}) => {
  try {
    const shoppingList = await Shopping.findAll({
      where: filters
    });
    return shoppingList;
  } catch (error) {
    const err = error as Error;
    logger.error("Error fetching meals:", { error: err.message });
    throw error;
  }
};

/**
 * Retrieves all shopping matching optional query filters, including associated ingredients.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const getSingleShopping = async (id) => {
  try {
    const shoppingEl = await Shopping.findOne({
      where:{
        id
      }, 
      include:{model: Ingredient}
    });
    return shoppingEl;
  } catch (error) {
    const err = error as Error;
    logger.error("Error fetching meals:", { error: err.message });
    throw error;
  }
};


export const generateShoppingList = async (): Promise<void> => {
  const shoppingDefaultElements = await Shopping.findAll({
    where: {
      isDefault: true,
    },
  });

  if (shoppingDefaultElements.length !== 1) {
    throw new GenericError(
      "Too much default list or no default list"
    );
  }

  const defaultShopping = shoppingDefaultElements[0];

  const defaultIngredients = await Ingredient.findAll({
    where: {
      default: true,
    },
  });

  await defaultShopping.addIngredients(defaultIngredients, {
    through: {
      checked: false,
    },
  });
};