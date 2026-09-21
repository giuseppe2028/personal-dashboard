import Ingredient from "../model/Ingredient.js";
import Meal from "../model/Meal.js";
import Shopping from "../model/Shopping.js";
import { NotFoundError } from "../errors/ServerError.js";
import { interactWithGemini } from "../external/ShoppingGeminiService.js";
export const getAllIngredients = async (filters) => {
    try {   
        // Logic to get all ingredients from the database
        const ingredients = await Ingredient.findAll({ where: filters });
        return ingredients;
    } catch (error) {
        console.error("Error fetching ingredients:", error);
        throw error;
    }
};


export const getAllMeals = async (filters) => {
    try {   
        // Logic to get all meals from the database
        const meals = await Meal.findAll({ where: filters });
        return meals;
    } catch (error) {
        console.error("Error fetching meals:", error);
        throw error;
    }
}; 

export const getSingleMeal = async (id) => {
    try {   
        // Logic to get a single meal from the database
        const meal = await Meal.findOne({ where: { id }});
        if (!meal) {
            throw new NotFoundError(`Meal with id ${id} not found`);
        }
        return meal;
    } catch (error) {
        console.error("Error fetching meals:", error);
        throw error;
    }
}; 

export const insertMeal = async (mealData) => {
    try {   
        // Logic to insert a new meal into the database
        console.log("Inserting meal:", mealData);
        const ingredients = mealData.ingredients;
        let ingredientsFromDatabase;
        let ingredientsNotInDatabase;
        if(ingredients && ingredients.size != 0 ){
            //search the ingredients: 
            ingredientsFromDatabase = Ingredient.findAll({where: {
                name: {
                    in: ingredients
                }
            } })
            ingredientsNotInDatabase = mealData.ingredients.filter((r)=> !ingredientsFromDatabase.includes(r.name));
            console.log(ingredientsNotInDatabase);
        }
        console.log("ingredeints:"+ingredientsFromDatabase);
         
        //interaction with gemini
       const messageFromGemini = interactWithGemini(messageMealConstructor(mealData.name,mealData.description,ingredientsNotInDatabase,mealData.ingredients))
        saveMeal()
    }
    catch (error) {
        console.error("Error inserting meal:", error);
        throw error;
    }
}; 


export const insertIngredient = async (ingredientData) => {
    try {   
        // Logic to insert a new ingredient into the database
    }
    catch (error) {
        console.error("Error inserting ingredient:", error);
        throw error;
    }
};


export const updateMeal = async (mealId, mealData) => {
    try {   
        // Logic to update an existing meal in the database
    }
    catch (error) {
        console.error("Error updating meal:", error);
        throw error;
    }
};

export const updateIngredient = async (ingredientId, ingredientData) => {
    try {   
        // Logic to update an existing ingredient in the database
    }
    catch (error) {
        console.error("Error updating ingredient:", error);
        throw error;
    }     
}; 


export const deleteMeal = async (mealId) => {
    try {   
        // Logic to delete a meal from the database
    }
    catch (error) {
        console.error("Error deleting meal:", error);
        throw error;
    }
};

export const deleteIngredient = async (ingredientId) => {
    try {   
        // Logic to delete an ingredient from the database
    }
    catch (error) {
        console.error("Error deleting ingredient:", error);
        throw error;
    }
};



export const getShoppingList = async () => {
    try {   
        // Logic to get the shopping list
        const shoppingList = await Shopping.findAll();
        return shoppingList;
    }
    catch (error) {
        console.error("Error fetching shopping list:", error);
        throw error;
    }
};


const saveMeal = async (mealToInsert)=>{
    const mealInserted = await Meal.create({
        name: mealToInsert.name,
        description: mealToInsert.description,
        kcal: mealToInsert.kcal,
        protein: mealToInsert.protein,
        fat: mealToInsert.fat,
        carbs: mealToInsert.carbs,
        preparation: mealToInsert.preparation,
        cookingTime: mealToInsert.cookingTime
    }); 
    return mealInserted; 
}

const saveNewIngredients = async (ingredientsToInsert)=>{
    const ingredientsToInsert = ingredientsToInsert.map((r)=>{
        return {
            name: r.name,
            kcal: r.kcal,
            protein: r.protein,
            fat: r.fat,
            carbs: r.carbs
        }; 
    })
    console.log("ingredientsToInsert");
    console.log(ingredientsToInsert);
    const ingredientInserted = Ingredient.bulkCreate(ingredientsToInsert);
}

const saveMealIngredientRelation = ()=>{

}

const messageMealConstructor = (name,description,ingredientsInDatabase, ingredients) => "{\"name\""+name+ ",\"description\""+ description+ ",\"ingredientsInDatabase\""+ ingredientsInDatabase + + ",\"ingredients\""+ ingredients +"}";
