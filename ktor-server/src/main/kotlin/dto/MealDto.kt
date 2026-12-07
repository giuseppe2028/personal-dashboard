package dto

import kotlinx.serialization.Serializable

@Serializable
data class MealDto(
    val id: Int = 0,
    val name: String,
    val description: String = "",
    val kcal: Int = 0,
    val protein: Double = 0.0,
    val cookingTime: Int = 0,
    val carb: Double = 0.0,
    val fat: Double = 0.0,
    val preparation: String = "",
    val ingredients: List<MealIngredientDto> = emptyList(),
)
