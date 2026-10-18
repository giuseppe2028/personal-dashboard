package factory

import dto.MealDto
import entity.MealEntity

fun MealEntity.toDto():MealDto{
    return MealDto(
        id= id.value,
        name = name,
        kcal = kcal,
        protein = protein,
        carb = carb,
        preparation = preparation,
        description = description,
        cookingTime = cookingTime,
        fat = fat,
        ingredients = mealIngredients.map { it.toDto() }
        )
}
