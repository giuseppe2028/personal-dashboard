import Shopping from './Shopping.js';
import Ingredient from './Ingredient.js';
import Meal from './Meal.js';

Shopping.belongsToMany(Ingredient, {
    through: 'ShoppingListIngredient'
});

Ingredient.belongsToMany(Shopping, {
    through: 'ShoppingListIngredient'
});

Ingredient.belongsToMany(Meal, {
    through: 'MealIngredient'
});

Meal.belongsToMany(Ingredient, {
    through: 'MealIngredient'
});