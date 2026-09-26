/**
 * @fileoverview Controller managing Meals, Ingredients, and Shopping List business logic.
 * @module controller/ShoppingController
 */

import Ingredient from "../model/Ingredient.js";
import Meal from "../model/Meal.js";
import Shopping from "../model/Shopping.js";
import { GenericError } from "../errors/ServerError.js";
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
    logger.error("Error fetching meals:", { error: error.message });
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
    logger.error("Error fetching meals:", { error: error.message });
    throw error;
  }
};


export const generateShoppingList = ()=>{
    const shoppingDefaultElement = Shopping.findAll({
      where:{
        isDefault: true
      }
    });
    if(shoppingDefaultElement.lenght != 1){
      throw new GenericError("too much default list or no default list"); 
    }
    //move all the ingredient with default list
    const defaultIngredients = Ingredient.findAll({
      where: {
        default: true
      }
    }); 
    shoppingDefaultElement.addIngredients(defaultIngredients,{checked: false});
}
