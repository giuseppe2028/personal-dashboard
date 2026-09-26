/**
 * @fileoverview Database Model Associations (Entity Relationships).
 * @module model/associations
 */

import Shopping from "./Shopping.js";
import Ingredient from "./Ingredient.js";
import Meal from "./Meal.js";
import { logger } from "../util/Logger.js";

// Many-to-Many: Shopping <-> Ingredient
Shopping.belongsToMany(Ingredient, {
  through: "ShoppingListIngredient",
  foreignKey: "shoppingId",
  otherKey: "ingredientId",
});

Ingredient.belongsToMany(Shopping, {
  through: "ShoppingListIngredient",
  foreignKey: "ingredientId",
  otherKey: "shoppingId",
});


// Many-to-Many: Meal <-> Ingredient
Meal.belongsToMany(Ingredient, {
  through: "MealIngredient",
  foreignKey: "mealId",
  otherKey: "ingredientId",
});

Ingredient.belongsToMany(Meal, {
  through: "MealIngredient",
  foreignKey: "ingredientId",
  otherKey: "mealId",
});

logger.info("Database model associations successfully initialized.");

export { Shopping, Ingredient, Meal };

