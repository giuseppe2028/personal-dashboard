/**
 * @fileoverview Database Model Associations (Entity Relationships).
 * @module model/associations
 */

import Shopping from "./Shopping.js";
import Ingredient from "./Ingredient.js";
import Meal from "./Meal.js";
import { logger } from "../util/Logger.js";
import Exspense from "./Exspense.js";
import Conto from "./Conto.js";
import CategoriaSpesa from "./CategoriaSpesa.js";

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

//1 Expenses is associate to 1 Conto
//1 conto is associated to many exoenses
Exspense.hasOne(Conto); 
Conto.belongsTo(Exspense);


//1 Expenses is associate to 1 CategoriaSpesa
//1 CategoriaSpesa is associated to many exoenses
Exspense.hasOne(CategoriaSpesa); 
CategoriaSpesa.belongsTo(Exspense);



logger.info("Database model associations successfully initialized.");

export { Shopping, Ingredient, Meal };

