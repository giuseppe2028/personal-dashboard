package dto

import kotlinx.serialization.Serializable

@Serializable
data class GeneratedMealResponse(
    val name: String,
    val description: String? = null,
    val kcal: Int,
    val protein: Double,
    val carb: Double,
    val fat: Double,
    val preparation: String,
    val cookingTime: Int,
    val newIngredients: List<GeneratedIngredient> = emptyList(),
    val ingredients: List<GeneratedIngredient> = emptyList()
)
