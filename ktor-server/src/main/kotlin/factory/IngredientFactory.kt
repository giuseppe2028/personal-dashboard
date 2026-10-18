package factory

import dto.IngredientDto
import dto.MealDto
import entity.IngredientEntity
import entity.MealEntity

fun IngredientEntity.toDto() = IngredientDto(
    id = id.value,
    name = name,
    kcal = kcal,
    protein = protein,
    fat = fat,
    carb = carb,
    default = default
)
