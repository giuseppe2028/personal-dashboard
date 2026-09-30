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
    logger.error("Error fetching shopping list:", { error: err.message });
    throw error;
  }
};


/**
 * Retrieves all shopping matching optional query filters, including associated ingredients.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const createShoppingList = async (body:any) => {
  try {
    const shoppingList = await Shopping.create({
      name: body.name,
    });
    return shoppingList;
  } catch (error) {
    const err = error as Error;
    logger.error("Error fetching shopping list:", { error: err.message });
    throw error;
  }
};

/**
 * Retrieves all the elements of a single shopping list.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const getSingleShopping = async (id:number) => {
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


/**
 * Retrieves all the elements of a single shopping list.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const insertIngredientToShoppingList = async (shoppingListNumer:number,reqBody:any) => {
  try {
    const shoppingEl = await Shopping.findOne({
      where:{
        id:shoppingListNumer
      }, 
    });

    const ingredient = await Ingredient.findOne({
      where:{
        id:reqBody.ingredientId
      }, 
    });

    if(ingredient == null){
      throw new Error("Ingredient Not Found");
    }


    await shoppingEl.addIngredient(ingredient);
    return shoppingEl;
  } catch (error) {
    const err = error as Error;
    logger.error("Error inserting ingredient to shopping list:", { error: err.message });
    throw error;
  }
};



/**
 * Retrieves all the elements of a single shopping list.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const deleteList = async (id:number) => {
  try {
    await Shopping.destroy({
      where:{
        id
      }
    });
    return true;
  } catch (error) {
    const err = error as Error;
    logger.error("Error deleting shopping list:", { error: err.message });
    throw error;
  }
};


/**
 * Retrieves all the elements of a single shopping list.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const deleteListIngredientFromList = async (id:number,ingredientId:number) => {
  try {
    const shopping = await Shopping.findOne({
      where:{
        id
      }
    });
    shopping.removeIngredient(ingredientId);
    return shopping;
  } catch (error) {
    const err = error as Error;
    logger.error("Error deleting shopping list:", { error: err.message });
    throw error;
  }
};

/**
 * Retrieves all the elements of a single shopping list.
 *
 * @param {Object} [filters={}] - Sequelize query filters.
 * @returns {Promise<Meal[]>} List of meals.
 */
export const modifyListIngredientFromList = async (id:number,ingredientId:number,body:any) => {
  try {
    const shopping = await Shopping.findOne({
      where:{
        id
      }
    });
    const ingredients = await shopping.getIngredients({
      where: {
        id: ingredientId
      }
    });
    ingredients.quantity = body.quantity; 
    ingredients.checked = body.checked; 
    return shopping;
  } catch (error) {
    const err = error as Error;
    logger.error("Error deleting shopping list:", { error: err.message });
    throw error;
  }
};

