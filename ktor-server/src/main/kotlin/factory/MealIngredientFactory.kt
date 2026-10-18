package factory

import dto.MealIngredientDto
import entity.MealIngredientEntity

fun MealIngredientEntity.toDto() = MealIngredientDto(
    ingredient = ingredient.toDto(),
    quantity = quantity,
    unityOfMeasure = unityOfMeasure
)